import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404

from .models import Quiz, Question, QuizAttempt, Enrollment, Course, Notification


def is_teacher(user):
    return (
        hasattr(user, "profile")
        and user.profile.role == "instructor"
    )


@login_required
@require_http_methods(["GET"])
def get_course_quiz(request, course_id):
    quiz = get_object_or_404(Quiz, course_id=course_id)

    enrolled = Enrollment.objects.filter(
        student=request.user,
        course_id=course_id
    ).exists()

    if not enrolled:
        return JsonResponse(
            {"message": "You must enroll in this course first."},
            status=403
        )

    questions = []

    for question in quiz.questions.all():
        questions.append({
            "id": question.id,
            "text": question.text,
            "options": {
                "A": question.option_a,
                "B": question.option_b,
                "C": question.option_c,
                "D": question.option_d,
            }
        })

    return JsonResponse({
        "status": "success",
        "quiz": {
            "id": quiz.id,
            "title": quiz.title,
            "pass_percentage": quiz.pass_percentage,
            "questions": questions,
        }
    })


@csrf_exempt
@login_required
@require_http_methods(["POST"])
def submit_quiz(request, course_id):
    enrolled = Enrollment.objects.filter(
        student=request.user,
        course_id=course_id
    ).exists()

    if not enrolled:
        return JsonResponse(
            {"message": "You must enroll in this course first."},
            status=403
        )

    quiz = get_object_or_404(Quiz, course_id=course_id)
    questions = list(quiz.questions.all())

    if not questions:
        return JsonResponse(
            {"message": "This quiz has no questions."},
            status=400
        )

    try:
        data = json.loads(request.body)
        answers = data.get("answers", {})
    except (json.JSONDecodeError, AttributeError, TypeError):
        return JsonResponse(
            {"message": "Invalid request data."},
            status=400
        )

    if not isinstance(data, dict) or not isinstance(answers, dict):
        return JsonResponse(
            {"message": "Answers must be an object."},
            status=400
        )

    correct = 0

    for question in questions:
        student_answer = str(
            answers.get(str(question.id), "")
        ).upper()

        if student_answer == question.correct_answer:
            correct += 1

    total = len(questions)
    percentage = round((correct / total) * 100, 2)
    passed = percentage >= quiz.pass_percentage

    attempt = QuizAttempt.objects.create(
        student=request.user,
        quiz=quiz,
        score=correct,
        total_questions=total,
        percentage=percentage,
        passed=passed,
    )

    return JsonResponse({
        "status": "success",
        "result": {
            "attempt_id": attempt.id,
            "score": correct,
            "total_questions": total,
            "percentage": percentage,
            "passed": passed,
            "pass_percentage": quiz.pass_percentage,
        }
    })


@login_required
@require_http_methods(["GET"])
def my_quiz_attempts(request, course_id):
    quiz = get_object_or_404(Quiz, course_id=course_id)

    attempts = QuizAttempt.objects.filter(
        student=request.user,
        quiz=quiz
    ).order_by("-attempted_at")

    results = []

    for attempt in attempts:
        results.append({
            "id": attempt.id,
            "score": attempt.score,
            "total_questions": attempt.total_questions,
            "percentage": attempt.percentage,
            "passed": attempt.passed,
            "attempted_at": attempt.attempted_at,
        })

    return JsonResponse({
        "status": "success",
        "attempts": results,
    })


@csrf_exempt
@login_required
@require_http_methods(["POST"])
def create_or_update_quiz(request, course_id):
    if not is_teacher(request.user):
        return JsonResponse(
            {"message": "Only teachers can manage quizzes."},
            status=403
        )

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id:
        return JsonResponse(
            {"message": "You can only manage quizzes for your own courses."},
            status=403
        )

    try:
        data = json.loads(request.body)

        if not isinstance(data, dict):
            raise ValueError

    except (json.JSONDecodeError, AttributeError, TypeError, ValueError):
        return JsonResponse(
            {"message": "Invalid request data."},
            status=400
        )

    title = data.get("title")
    pass_percentage = data.get("pass_percentage", 50)

    if not title or not isinstance(title, str):
        return JsonResponse(
            {"message": "Quiz title is required."},
            status=400
        )

    try:
        pass_percentage = float(pass_percentage)
    except (TypeError, ValueError):
        return JsonResponse(
            {"message": "Pass percentage must be a number."},
            status=400
        )

    if not 0 <= pass_percentage <= 100:
        return JsonResponse(
            {"message": "Pass percentage must be between 0 and 100."},
            status=400
        )

    quiz, created = Quiz.objects.update_or_create(
        course=course,
        defaults={
            "title": title.strip(),
            "pass_percentage": pass_percentage,
        }
    )

    if created:
        enrolled_student_ids = Enrollment.objects.filter(
            course=course
        ).values_list("student_id", flat=True)

        Notification.objects.bulk_create([
            Notification(
                student_id=student_id,
                course=course,
                title="اختبار جديد",
                message=f"تم إنشاء اختبار جديد: {quiz.title}",
                notification_type="quiz",
            )
            for student_id in enrolled_student_ids
        ])

    return JsonResponse({
        "status": "success",
        "message": (
            "Quiz created successfully."
            if created else "Quiz updated successfully."
        ),
        "quiz": {
            "id": quiz.id,
            "title": quiz.title,
            "pass_percentage": quiz.pass_percentage,
            "course_id": course.id,
        }
    })


@csrf_exempt
@login_required
@require_http_methods(["POST"])
def add_quiz_question(request, course_id):
    if not is_teacher(request.user):
        return JsonResponse(
            {"message": "Only teachers can add questions."},
            status=403
        )

    quiz = get_object_or_404(Quiz, course_id=course_id)

    if quiz.course.instructor_id != request.user.id:
        return JsonResponse(
            {"message": "You can only add questions to your own courses."},
            status=403
        )

    try:
        data = json.loads(request.body)

        if not isinstance(data, dict):
            raise ValueError

    except (json.JSONDecodeError, AttributeError, TypeError, ValueError):
        return JsonResponse(
            {"message": "Invalid request data."},
            status=400
        )

    text = data.get("text")
    option_a = data.get("option_a")
    option_b = data.get("option_b")
    option_c = data.get("option_c")
    option_d = data.get("option_d")
    correct_answer = str(data.get("correct_answer", "")).upper()

    if not all([text, option_a, option_b, option_c, option_d]):
        return JsonResponse(
            {"message": "Question text and all four options are required."},
            status=400
        )

    if correct_answer not in ["A", "B", "C", "D"]:
        return JsonResponse(
            {"message": "Correct answer must be A, B, C, or D."},
            status=400
        )

    question = Question.objects.create(
        quiz=quiz,
        text=text,
        option_a=option_a,
        option_b=option_b,
        option_c=option_c,
        option_d=option_d,
        correct_answer=correct_answer,
    )

    return JsonResponse({
        "status": "success",
        "message": "Question added successfully.",
        "question": {
            "id": question.id,
            "text": question.text,
            "options": {
                "A": question.option_a,
                "B": question.option_b,
                "C": question.option_c,
                "D": question.option_d,
            }
        }
    }, status=201)

@login_required
@require_http_methods(["GET"])
def instructor_quiz_results(request, course_id):
    if not is_teacher(request.user):
        return JsonResponse({"message": "Only teachers can view quiz results."}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id:
        return JsonResponse({"message": "You can only view your own course results."}, status=403)

    quiz = Quiz.objects.filter(course=course).first()

    if not quiz:
        return JsonResponse({
            "status": "success",
            "quiz": None,
            "attempts": [],
            "total_attempts": 0
        })

    attempts = QuizAttempt.objects.filter(
        quiz=quiz
    ).select_related("student").order_by("-attempted_at")

    results = []

    for attempt in attempts:
        results.append({
            "id": attempt.id,
            "student_username": attempt.student.username,
            "student_name": attempt.student.get_full_name() or attempt.student.username,
            "score": attempt.score,
            "total_questions": attempt.total_questions,
            "percentage": attempt.percentage,
            "passed": attempt.passed,
            "attempted_at": attempt.attempted_at,
        })

    return JsonResponse({
        "status": "success",
        "quiz": {
            "id": quiz.id,
            "title": quiz.title,
            "pass_percentage": quiz.pass_percentage,
        },
        "attempts": results,
        "total_attempts": len(results),
    })
@csrf_exempt
@login_required
@require_http_methods(["POST"])
def update_quiz_question(request, course_id, question_id):
    if not is_teacher(request.user):
        return JsonResponse({"message": "Only teachers can edit questions."}, status=403)

    question = get_object_or_404(
        Question,
        id=question_id,
        quiz__course_id=course_id
    )

    if question.quiz.course.instructor_id != request.user.id:
        return JsonResponse({"message": "You can only edit questions in your own courses."}, status=403)

    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError
    except (json.JSONDecodeError, AttributeError, TypeError, ValueError):
        return JsonResponse({"message": "Invalid request data."}, status=400)

    fields = ["text", "option_a", "option_b", "option_c", "option_d"]
    values = {field: data.get(field) for field in fields}

    if not all(isinstance(value, str) and value.strip() for value in values.values()):
        return JsonResponse({"message": "Question text and all four options are required."}, status=400)

    correct_answer = str(data.get("correct_answer", "")).upper()
    if correct_answer not in ["A", "B", "C", "D"]:
        return JsonResponse({"message": "Correct answer must be A, B, C, or D."}, status=400)

    for field, value in values.items():
        setattr(question, field, value.strip())

    question.correct_answer = correct_answer
    question.save()

    return JsonResponse({
        "status": "success",
        "message": "Question updated successfully.",
        "question": {
            "id": question.id,
            "text": question.text,
            "options": {
                "A": question.option_a,
                "B": question.option_b,
                "C": question.option_c,
                "D": question.option_d
            }
        }
    })


@csrf_exempt
@login_required
@require_http_methods(["DELETE"])
def delete_quiz_question(request, course_id, question_id):
    if not is_teacher(request.user):
        return JsonResponse({"message": "Only teachers can delete questions."}, status=403)

    question = get_object_or_404(
        Question,
        id=question_id,
        quiz__course_id=course_id
    )

    if question.quiz.course.instructor_id != request.user.id:
        return JsonResponse({"message": "You can only delete questions in your own courses."}, status=403)

    question.delete()

    return JsonResponse({
        "status": "success",
        "message": "Question deleted successfully."
    })
@login_required
@require_http_methods(["GET"])
def instructor_quiz_questions(request, course_id):
    if not is_teacher(request.user):
        return JsonResponse({"message": "Only teachers can view quiz questions."}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id:
        return JsonResponse({"message": "You can only view questions in your own courses."}, status=403)

    quiz = Quiz.objects.filter(course=course).first()

    if not quiz:
        return JsonResponse({
            "status": "success",
            "quiz": None,
            "questions": []
        })

    questions = Question.objects.filter(quiz=quiz).order_by("id")

    results = []
    for question in questions:
        results.append({
            "id": question.id,
            "text": question.text,
            "option_a": question.option_a,
            "option_b": question.option_b,
            "option_c": question.option_c,
            "option_d": question.option_d,
            "correct_answer": question.correct_answer
        })

    return JsonResponse({
        "status": "success",
        "quiz": {
            "id": quiz.id,
            "title": quiz.title,
            "pass_percentage": quiz.pass_percentage
        },
        "questions": results
    })
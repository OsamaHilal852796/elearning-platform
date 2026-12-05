import json
import uuid
from decimal import Decimal, InvalidOperation

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST, require_http_methods
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404
from django.db.models import Avg, Count
from django.utils import timezone

from .models import (
    Course,
    Lesson,
    Category,
    UserProfile,
    Enrollment,
    LessonProgress,
    Review,
    Certificate,
    Notification,
    Assignment,
    AssignmentSubmission,
)


def get_json_data(request):
    try:
        return json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def home(request):
    return JsonResponse({
        "message": "Welcome to EduPlatform API",
        "status": "success",
        "platform": "E-Learning Platform",
    })


@require_http_methods(["GET"])
def courses_list(request):
    courses = Course.objects.filter(status="published").select_related(
        "instructor", "category"
    )

    data = []

    for course in courses:
        data.append({
            "id": course.id,
            "title": course.title,
            "description": course.description,
            "instructor": course.instructor.username,
            "category": course.category.name if course.category else None,
            "price": str(course.price),
            "thumbnail": course.thumbnail,
            "status": course.status,
        })

    return JsonResponse({
        "status": "success",
        "count": len(data),
        "courses": data,
    })


@csrf_exempt
@require_POST
def add_course(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    try:
        data = get_json_data(request)

        if data is None:
            return JsonResponse({"error": "بيانات غير صحيحة"}, status=400)

        title = data.get("title", "").strip()
        description = data.get("description", "").strip()
        price = Decimal(str(data.get("price", 0)))
        category_id = data.get("category_id")
        thumbnail = data.get("thumbnail", "").strip()

        if not title:
            return JsonResponse({"error": "عنوان الكورس مطلوب"}, status=400)

        category = None

        if category_id:
            category = Category.objects.filter(id=category_id).first()

        course = Course.objects.create(
            title=title,
            description=description,
            instructor=request.user,
            category=category,
            price=price,
            thumbnail=thumbnail,
            status=data.get("status", "draft"),
        )

        return JsonResponse({
            "status": "success",
            "message": "تم إنشاء الكورس بنجاح",
            "course_id": course.id,
        }, status=201)

    except (InvalidOperation, ValueError, TypeError):
        return JsonResponse({"error": "السعر غير صحيح"}, status=400)


@csrf_exempt
@require_POST
def update_course(request, course_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id and not request.user.is_superuser:
        return JsonResponse({"error": "غير مسموح لك بتعديل هذا الكورس"}, status=403)

    data = get_json_data(request)

    if data is None:
        return JsonResponse({"error": "بيانات غير صحيحة"}, status=400)

    if "title" in data:
        course.title = data["title"].strip()

    if "description" in data:
        course.description = data["description"].strip()

    if "price" in data:
        try:
            course.price = Decimal(str(data["price"]))
        except (InvalidOperation, ValueError, TypeError):
            return JsonResponse({"error": "السعر غير صحيح"}, status=400)

    if "thumbnail" in data:
        course.thumbnail = data["thumbnail"].strip()

    if "status" in data:
        course.status = data["status"]

    if "category_id" in data:
        course.category = Category.objects.filter(
            id=data["category_id"]
        ).first()

    course.save()

    return JsonResponse({
        "status": "success",
        "message": "تم تحديث الكورس بنجاح",
    })


@csrf_exempt
@require_POST
def delete_course(request, course_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id and not request.user.is_superuser:
        return JsonResponse({"error": "غير مسموح لك بحذف هذا الكورس"}, status=403)

    course.delete()

    return JsonResponse({
        "status": "success",
        "message": "تم حذف الكورس بنجاح",
    })


@require_http_methods(["GET"])
def course_lessons(request, course_id):
    course = get_object_or_404(Course, id=course_id)

    lessons = Lesson.objects.filter(course=course).order_by("order", "id")

    data = []

    for lesson in lessons:
        data.append({
            "id": lesson.id,
            "title": lesson.title,
            "description": lesson.description,
            "video_url": lesson.video_url,
            "order": lesson.order,
        })

    return JsonResponse({
        "status": "success",
        "course_id": course.id,
        "count": len(data),
        "lessons": data,
    })


@csrf_exempt
@require_POST
def add_lesson(request, course_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id and not request.user.is_superuser:
        return JsonResponse({"error": "غير مسموح لك بإضافة درس"}, status=403)

    data = get_json_data(request)

    if data is None:
        return JsonResponse({"error": "بيانات غير صحيحة"}, status=400)

    title = data.get("title", "").strip()

    if not title:
        return JsonResponse({"error": "عنوان الدرس مطلوب"}, status=400)

    lesson = Lesson.objects.create(
        course=course,
        title=title,
        description=data.get("description", ""),
        video_url=data.get("video_url", ""),
        order=data.get("order", 1),
    )

    enrolled_student_ids = Enrollment.objects.filter(
        course=course
    ).values_list("student_id", flat=True)

    Notification.objects.bulk_create([
        Notification(
            student_id=student_id,
            course=course,
            title="درس جديد",
            message=f"تمت إضافة درس جديد: {lesson.title}",
            notification_type="lesson",
        )
        for student_id in enrolled_student_ids
    ])

    return JsonResponse({
        "status": "success",
        "message": "تمت إضافة الدرس بنجاح",
        "lesson_id": lesson.id,
    }, status=201)


@csrf_exempt
@require_POST
def update_lesson(request, lesson_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    lesson = get_object_or_404(Lesson, id=lesson_id)

    if lesson.course.instructor_id != request.user.id and not request.user.is_superuser:
        return JsonResponse({"error": "غير مسموح لك بتعديل هذا الدرس"}, status=403)

    data = get_json_data(request)

    if data is None:
        return JsonResponse({"error": "بيانات غير صحيحة"}, status=400)

    if "title" in data:
        lesson.title = data["title"].strip()

    if "description" in data:
        lesson.description = data["description"]

    if "video_url" in data:
        lesson.video_url = data["video_url"]

    if "order" in data:
        lesson.order = data["order"]

    lesson.save()

    return JsonResponse({
        "status": "success",
        "message": "تم تحديث الدرس بنجاح",
    })


@csrf_exempt
@require_http_methods("DELETE")
def delete_lesson(request, lesson_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    lesson = get_object_or_404(Lesson, id=lesson_id)

    if lesson.course.instructor_id != request.user.id and not request.user.is_superuser:
        return JsonResponse({"error": "غير مسموح لك بحذف هذا الدرس"}, status=403)

    lesson.delete()

    return JsonResponse({
        "status": "success",
        "message": "تم حذف الدرس بنجاح",
    })


@csrf_exempt
@require_POST
def enroll_course(request, course_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    profile = UserProfile.objects.filter(user=request.user).first()

    if not profile or profile.role != "student":
        return JsonResponse({"error": "هذه الخدمة متاحة للطلاب فقط"}, status=403)

    course = get_object_or_404(Course, id=course_id, status="published")

    if course.instructor_id == request.user.id:
        return JsonResponse({"error": "لا يمكنك التسجيل في كورسك"}, status=400)

    enrollment, created = Enrollment.objects.get_or_create(
        student=request.user,
        course=course,
    )

    return JsonResponse({
        "status": "success",
        "message": "تم التسجيل في الكورس بنجاح" if created else "أنت مسجل بالفعل",
        "course_id": course.id,
    })


@login_required
@require_http_methods(["GET"])
def instructor_course_students(request, course_id):
    profile = UserProfile.objects.filter(user=request.user).first()

    if not profile or profile.role != "instructor":
        return JsonResponse({"error": "هذه الخدمة متاحة للمدرسين فقط"}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id:
        return JsonResponse({"error": "غير مسموح لك بعرض طلاب هذا الكورس"}, status=403)

    enrollments = Enrollment.objects.filter(
        course=course
    ).select_related("student").order_by("-enrolled_at")

    students = []

    for enrollment in enrollments:
        student = enrollment.student
        student_profile = UserProfile.objects.filter(user=student).first()

        students.append({
            "id": student.id,
            "username": student.username,
            "name": student.get_full_name() or student.username,
            "email": student.email,
            "phone": student_profile.phone if student_profile else "",
            "enrolled_at": enrollment.enrolled_at,
        })

    return JsonResponse({
        "status": "success",
        "course_id": course.id,
        "course_title": course.title,
        "total_students": len(students),
        "students": students,
    })

@require_http_methods(["GET"])
def my_courses(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    enrollments = Enrollment.objects.filter(
        student=request.user
    ).select_related("course", "course__instructor", "course__category")

    data = []

    for enrollment in enrollments:
        course = enrollment.course

        data.append({
            "id": course.id,
            "title": course.title,
            "description": course.description,
            "instructor": course.instructor.username,
            "category": course.category.name if course.category else None,
            "price": str(course.price),
            "thumbnail": course.thumbnail,
            "enrolled_at": enrollment.enrolled_at,
        })

    return JsonResponse({
        "status": "success",
        "count": len(data),
        "courses": data,
    })


@require_http_methods(["GET"])
def course_progress(request, course_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    profile = UserProfile.objects.filter(user=request.user).first()

    if not profile or profile.role != "student":
        return JsonResponse({"error": "هذه الخدمة متاحة للطلاب فقط"}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if not Enrollment.objects.filter(
        student=request.user,
        course=course,
    ).exists():
        return JsonResponse({"error": "يجب التسجيل في الكورس أولاً"}, status=403)

    lessons = Lesson.objects.filter(course=course).order_by("order", "id")

    total_lessons = lessons.count()

    completed_ids = set(
        LessonProgress.objects.filter(
            student=request.user,
            lesson__course=course,
            completed=True,
        ).values_list("lesson_id", flat=True)
    )

    completed_lessons = len(completed_ids)
    remaining_lessons = total_lessons - completed_lessons

    percentage = (
        round((completed_lessons / total_lessons) * 100)
        if total_lessons else 0
    )

    lesson_data = []

    for lesson in lessons:
        lesson_data.append({
            "id": lesson.id,
            "title": lesson.title,
            "completed": lesson.id in completed_ids,
        })

    return JsonResponse({
        "status": "success",
        "course_id": course.id,
        "total_lessons": total_lessons,
        "completed_lessons": completed_lessons,
        "remaining_lessons": remaining_lessons,
        "progress_percentage": percentage,
        "percentage": percentage,
        "lessons": lesson_data,
    })


@csrf_exempt
@require_POST
def complete_lesson(request, lesson_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    profile = UserProfile.objects.filter(user=request.user).first()

    if not profile or profile.role != "student":
        return JsonResponse({"error": "هذه الخدمة متاحة للطلاب فقط"}, status=403)

    lesson = get_object_or_404(Lesson, id=lesson_id)

    if not Enrollment.objects.filter(
        student=request.user,
        course=lesson.course,
    ).exists():
        return JsonResponse({"error": "يجب التسجيل في الكورس أولاً"}, status=403)

    progress, created = LessonProgress.objects.get_or_create(
        student=request.user,
        lesson=lesson,
        defaults={"completed": True},
    )

    if not created and not progress.completed:
        progress.completed = True
        progress.save(update_fields=["completed", "updated_at"])

    return JsonResponse({
        "status": "success",
        "message": "تم تسجيل الدرس كمكتمل",
        "lesson_id": lesson.id,
        "completed": True,
    })


# =========================
# Course Reviews
# =========================

@require_http_methods(["GET"])
def course_reviews(request, course_id):
    course = get_object_or_404(Course, id=course_id)

    reviews = Review.objects.filter(
        course=course
    ).select_related("student").order_by("-created_at")

    data = []

    for review in reviews:
        data.append({
            "id": review.id,
            "student": review.student.username,
            "rating": review.rating,
            "comment": review.comment,
            "created_at": review.created_at,
        })

    stats = reviews.aggregate(
        average_rating=Avg("rating"),
        total_reviews=Count("id"),
    )

    return JsonResponse({
        "status": "success",
        "course_id": course.id,
        "average_rating": round(stats["average_rating"] or 0, 1),
        "total_reviews": stats["total_reviews"],
        "reviews": data,
    })


@csrf_exempt
@require_POST
def add_review(request, course_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    profile = UserProfile.objects.filter(user=request.user).first()

    if not profile or profile.role != "student":
        return JsonResponse({"error": "التقييم متاح للطلاب فقط"}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if not Enrollment.objects.filter(
        student=request.user,
        course=course,
    ).exists():
        return JsonResponse({
            "error": "يجب التسجيل في الكورس قبل تقييمه"
        }, status=403)

    data = get_json_data(request)

    if data is None:
        return JsonResponse({"error": "بيانات غير صحيحة"}, status=400)

    try:
        rating = int(data.get("rating"))
    except (ValueError, TypeError):
        return JsonResponse({"error": "التقييم يجب أن يكون رقمًا من 1 إلى 5"}, status=400)

    if rating < 1 or rating > 5:
        return JsonResponse({"error": "التقييم يجب أن يكون من 1 إلى 5"}, status=400)

    comment = data.get("comment", "").strip()

    existing_review = Review.objects.filter(
        student=request.user,
        course=course,
    ).first()

    if existing_review:
        return JsonResponse({
            "error": "لقد قمت بتقييم هذا الكورس بالفعل"
        }, status=409)

    review = Review.objects.create(
        student=request.user,
        course=course,
        rating=rating,
        comment=comment,
    )

    return JsonResponse({
        "status": "success",
        "message": "تم إرسال تقييمك بنجاح",
        "review": {
            "id": review.id,
            "rating": review.rating,
            "comment": review.comment,
        },
    }, status=201)


# =========================
# Course Certificates
# =========================

@csrf_exempt
@require_POST
def issue_certificate(request, course_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    profile = UserProfile.objects.filter(user=request.user).first()

    if not profile or profile.role != "student":
        return JsonResponse({
            "error": "الشهادات متاحة للطلاب فقط"
        }, status=403)

    course = get_object_or_404(Course, id=course_id)

    enrolled = Enrollment.objects.filter(
        student=request.user,
        course=course,
    ).exists()

    if not enrolled:
        return JsonResponse({
            "error": "يجب التسجيل في الكورس أولاً"
        }, status=403)

    total_lessons = Lesson.objects.filter(course=course).count()

    if total_lessons == 0:
        return JsonResponse({
            "error": "هذا الكورس لا يحتوي على دروس بعد"
        }, status=400)

    completed_lessons = LessonProgress.objects.filter(
        student=request.user,
        lesson__course=course,
        completed=True,
    ).count()

    if completed_lessons < total_lessons:
        return JsonResponse({
            "error": "يجب إكمال جميع دروس الكورس أولاً",
            "completed_lessons": completed_lessons,
            "total_lessons": total_lessons,
            "remaining_lessons": total_lessons - completed_lessons,
        }, status=400)

    certificate, created = Certificate.objects.get_or_create(
        student=request.user,
        course=course,
        defaults={
            "certificate_code": f"EDU-{uuid.uuid4().hex[:12].upper()}"
        },
    )

    return JsonResponse({
        "status": "success",
        "message": (
            "تم إصدار الشهادة بنجاح"
            if created else "لقد حصلت على شهادة هذا الكورس بالفعل"
        ),
        "certificate": {
            "id": certificate.id,
            "certificate_code": certificate.certificate_code,
            "student": request.user.username,
            "course": course.title,
            "issued_at": certificate.issued_at,
        },
    }, status=201 if created else 200)


@require_http_methods(["GET"])
def my_certificates(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "يجب تسجيل الدخول أولاً"}, status=401)

    certificates = Certificate.objects.filter(
        student=request.user
    ).select_related("course").order_by("-issued_at")

    data = []

    for certificate in certificates:
        data.append({
            "id": certificate.id,
            "certificate_code": certificate.certificate_code,
            "student": request.user.username,
            "course": certificate.course.title,
            "course_id": certificate.course.id,
            "issued_at": certificate.issued_at,
        })

    return JsonResponse({
        "status": "success",
        "count": len(data),
        "certificates": data,
    })

@login_required
@require_http_methods(["GET"])
def instructor_course_progress(request, course_id):
    if not UserProfile.objects.filter(
        user=request.user,
        role="instructor"
    ).exists():
        return JsonResponse({"error": "غير مسموح"}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id:
        return JsonResponse({"error": "غير مسموح"}, status=403)

    total_lessons = Lesson.objects.filter(course=course).count()
    enrollments = Enrollment.objects.filter(
        course=course
    ).select_related("student")

    students = []

    for enrollment in enrollments:
        student = enrollment.student

        completed = LessonProgress.objects.filter(
            student=student,
            lesson__course=course,
            completed=True
        ).count()

        remaining = max(total_lessons - completed, 0)

        percentage = (
            round((completed / total_lessons) * 100)
            if total_lessons > 0 else 0
        )

        students.append({
            "id": student.id,
            "username": student.username,
            "name": student.get_full_name() or student.username,
            "email": student.email,
            "completed_lessons": completed,
            "remaining_lessons": remaining,
            "progress_percentage": percentage
        })

    return JsonResponse({
        "status": "success",
        "course_id": course.id,
        "course_title": course.title,
        "total_lessons": total_lessons,
        "total_students": len(students),
        "students": students
    })

@login_required
@require_http_methods(["GET"])
def instructor_course_statistics(request, course_id):
    from .models import QuizAttempt

    if not UserProfile.objects.filter(
        user=request.user,
        role="instructor"
    ).exists():
        return JsonResponse({"error": "غير مسموح"}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id:
        return JsonResponse({"error": "غير مسموح"}, status=403)

    enrollments = Enrollment.objects.filter(course=course)
    total_students = enrollments.count()
    total_lessons = Lesson.objects.filter(course=course).count()

    progress_sum = 0

    for enrollment in enrollments:
        completed = LessonProgress.objects.filter(
            student=enrollment.student,
            lesson__course=course,
            completed=True
        ).count()

        percentage = (
            (completed / total_lessons) * 100
            if total_lessons > 0 else 0
        )

        progress_sum += min(percentage, 100)

    average_progress = (
        round(progress_sum / total_students, 1)
        if total_students > 0 else 0
    )

    attempts = QuizAttempt.objects.filter(quiz__course=course)
    total_attempts = attempts.count()
    passed_attempts = attempts.filter(passed=True).count()

    pass_rate = (
        round((passed_attempts / total_attempts) * 100, 1)
        if total_attempts > 0 else 0
    )

    return JsonResponse({
        "status": "success",
        "course_title": course.title,
        "total_students": total_students,
        "total_lessons": total_lessons,
        "average_progress": average_progress,
        "total_attempts": total_attempts,
        "passed_attempts": passed_attempts,
        "pass_rate": pass_rate
    })

@login_required
@require_http_methods(["GET"])
def instructor_course_reviews(request, course_id):
    if not UserProfile.objects.filter(
        user=request.user,
        role="instructor"
    ).exists():
        return JsonResponse({"error": "غير مسموح"}, status=403)

    course = get_object_or_404(Course, id=course_id)

    if course.instructor_id != request.user.id:
        return JsonResponse({"error": "غير مسموح"}, status=403)

    reviews = Review.objects.filter(
        course=course
    ).select_related("student").order_by("-created_at")

    total_reviews = reviews.count()

    average_rating = reviews.aggregate(
        average=Avg("rating")
    )["average"] or 0

    results = []

    for review in reviews:
        results.append({
            "id": review.id,
            "student_name": review.student.get_full_name() or review.student.username,
            "username": review.student.username,
            "rating": review.rating,
            "comment": review.comment,
            "created_at": review.created_at.isoformat()
        })

    return JsonResponse({
        "status": "success",
        "course_title": course.title,
        "total_reviews": total_reviews,
        "average_rating": round(average_rating, 1),
        "reviews": results
    })


@login_required
@require_http_methods(["GET"])
def student_notifications(request):
    if not hasattr(request.user, "profile") or request.user.profile.role != "student":
        return JsonResponse({"message": "Students only."}, status=403)

    notifications = Notification.objects.filter(
        student=request.user
    ).select_related("course")

    data = [{
        "id": item.id,
        "title": item.title,
        "message": item.message,
        "type": item.notification_type,
        "course_id": item.course_id,
        "course_title": item.course.title,
        "is_read": item.is_read,
        "created_at": item.created_at.isoformat(),
    } for item in notifications]

    return JsonResponse({
        "notifications": data,
        "unread_count": notifications.filter(is_read=False).count(),
    })


@csrf_exempt
@login_required
@require_POST
def mark_notification_read(request, notification_id):
    if not hasattr(request.user, "profile") or request.user.profile.role != "student":
        return JsonResponse({"message": "Students only."}, status=403)

    notification = get_object_or_404(
        Notification,
        id=notification_id,
        student=request.user
    )
    notification.is_read = True
    notification.save(update_fields=["is_read"])

    return JsonResponse({"status": "success", "message": "تم تحديد الإشعار كمقروء."})


# ==================================================
# ASSIGNMENTS
# ==================================================

@login_required
@require_http_methods(["GET", "POST"])
def assignment_list(request, course_id):
    course = get_object_or_404(Course, id=course_id)

    if request.method == "GET":
        if not hasattr(request.user, "profile"):
            return JsonResponse({"message": "Profile required."}, status=403)

        if request.user.profile.role == "student":
            enrolled = Enrollment.objects.filter(
                student=request.user,
                course=course
            ).exists()

            if not enrolled:
                return JsonResponse({"message": "Enrollment required."}, status=403)

        elif request.user.profile.role == "instructor":
            if course.instructor_id != request.user.id:
                return JsonResponse({"message": "Forbidden."}, status=403)
        else:
            return JsonResponse({"message": "Forbidden."}, status=403)

        assignments = Assignment.objects.filter(course=course)

        result = []
        for item in assignments:
            submission = AssignmentSubmission.objects.filter(
                assignment=item,
                student=request.user
            ).first() if request.user.profile.role == "student" else None

            result.append({
                "id": item.id,
                "title": item.title,
                "description": item.description,
                "due_date": item.due_date.isoformat() if item.due_date else None,
                "max_score": item.max_score,
                "created_at": item.created_at.isoformat(),
                "submission": {
                    "id": submission.id,
                    "answer": submission.answer,
                    "score": float(submission.score) if submission.score is not None else None,
                    "feedback": submission.feedback,
                    "submitted_at": submission.submitted_at.isoformat(),
                    "graded": submission.score is not None,
                } if submission else None,
            })

        return JsonResponse({"assignments": result})

    if not hasattr(request.user, "profile") or request.user.profile.role != "instructor":
        return JsonResponse({"message": "Instructors only."}, status=403)

    if course.instructor_id != request.user.id:
        return JsonResponse({"message": "You do not own this course."}, status=403)

    try:
        data = json.loads(request.body)
        title = str(data.get("title", "")).strip()
        description = str(data.get("description", "")).strip()
        due_date = data.get("due_date") or None
        max_score = int(data.get("max_score", 100))

        if not title or not description:
            return JsonResponse({"message": "Title and description are required."}, status=400)

        if max_score < 1:
            return JsonResponse({"message": "Maximum score must be positive."}, status=400)

        if due_date:
            due_date = timezone.datetime.fromisoformat(due_date)
            if timezone.is_naive(due_date):
                due_date = timezone.make_aware(due_date)

        assignment = Assignment.objects.create(
            course=course,
            title=title,
            description=description,
            due_date=due_date,
            max_score=max_score
        )

        student_ids = Enrollment.objects.filter(
            course=course
        ).values_list("student_id", flat=True)

        Notification.objects.bulk_create([
            Notification(
                student_id=student_id,
                course=course,
                title="واجب جديد",
                message=f"تم إضافة واجب جديد: {assignment.title}",
                notification_type="lesson"
            )
            for student_id in student_ids
        ])

        return JsonResponse({
            "status": "success",
            "assignment": {
                "id": assignment.id,
                "title": assignment.title
            }
        }, status=201)

    except (ValueError, TypeError, json.JSONDecodeError):
        return JsonResponse({"message": "Invalid assignment data."}, status=400)


@login_required
@csrf_exempt
@require_POST
def submit_assignment(request, assignment_id):
    if not hasattr(request.user, "profile") or request.user.profile.role != "student":
        return JsonResponse({"message": "Students only."}, status=403)

    assignment = get_object_or_404(Assignment, id=assignment_id)

    enrolled = Enrollment.objects.filter(
        student=request.user,
        course=assignment.course
    ).exists()

    if not enrolled:
        return JsonResponse({"message": "Enrollment required."}, status=403)

    if assignment.due_date and timezone.now() > assignment.due_date:
        return JsonResponse({"message": "Assignment deadline has passed."}, status=400)

    uploaded = request.FILES.get("file")
    allowed_extensions = {".pdf", ".doc", ".docx", ".ppt", ".pptx",
                          ".jpg", ".jpeg", ".png", ".zip"}

    if uploaded:
        extension = __import__("os").path.splitext(uploaded.name)[1].lower()
        if extension not in allowed_extensions:
            return JsonResponse({"message": "نوع الملف غير مسموح."}, status=400)
        if uploaded.size > 10 * 1024 * 1024:
            return JsonResponse({"message": "حجم الملف يجب ألا يتجاوز 10 ميجابايت."}, status=400)

    if request.content_type and "multipart/form-data" in request.content_type:
        answer = request.POST.get("answer", "").strip()
    else:
        try:
            data = json.loads(request.body or "{}")
            answer = str(data.get("answer", "")).strip()
        except (ValueError, TypeError, json.JSONDecodeError):
            return JsonResponse({"message": "Invalid submission data."}, status=400)

    existing = AssignmentSubmission.objects.filter(
        assignment=assignment,
        student=request.user
    ).first()

    if not answer and not uploaded and not (existing and existing.file):
        return JsonResponse({"message": "اكتب إجابة أو ارفع ملفاً قبل التسليم."}, status=400)

    submission, created = AssignmentSubmission.objects.get_or_create(
        assignment=assignment,
        student=request.user,
        defaults={"answer": answer}
    )

    submission.answer = answer
    if uploaded:
        submission.file = uploaded

    submission.score = None
    submission.feedback = ""
    submission.graded_at = None
    submission.save()

    return JsonResponse({
        "status": "success",
        "message": "تم تسليم الواجب بنجاح.",
        "submission_id": submission.id,
        "file_url": request.build_absolute_uri(submission.file.url) if submission.file else None
    }, status=201 if created else 200)


@login_required
@require_http_methods(["GET"])
def instructor_assignment_submissions(request, assignment_id):
    if not hasattr(request.user, "profile") or request.user.profile.role != "instructor":
        return JsonResponse({"message": "Instructors only."}, status=403)

    assignment = get_object_or_404(Assignment, id=assignment_id)

    if assignment.course.instructor_id != request.user.id:
        return JsonResponse({"message": "Forbidden."}, status=403)

    submissions = AssignmentSubmission.objects.filter(
        assignment=assignment
    ).select_related("student")

    return JsonResponse({
        "submissions": [{
            "id": item.id,
            "student_id": item.student_id,
            "student": item.student.username,
            "answer": item.answer,
            "file_url": request.build_absolute_uri(item.file.url) if item.file else None,
            "file_name": item.file.name.split("/")[-1] if item.file else None,
            "score": float(item.score) if item.score is not None else None,
            "feedback": item.feedback,
            "submitted_at": item.submitted_at.isoformat(),
            "graded": item.score is not None,
        } for item in submissions]
    })


@login_required
@csrf_exempt
@require_POST
def grade_assignment_submission(request, submission_id):
    if not hasattr(request.user, "profile") or request.user.profile.role != "instructor":
        return JsonResponse({"message": "Instructors only."}, status=403)

    submission = get_object_or_404(
        AssignmentSubmission,
        id=submission_id
    )

    if submission.assignment.course.instructor_id != request.user.id:
        return JsonResponse({"message": "Forbidden."}, status=403)

    try:
        data = json.loads(request.body)
        score = float(data.get("score"))
        feedback = str(data.get("feedback", ""))

        if score < 0 or score > submission.assignment.max_score:
            return JsonResponse({
                "message": f"Score must be between 0 and {submission.assignment.max_score}."
            }, status=400)

        submission.score = score
        submission.feedback = feedback
        submission.graded_at = timezone.now()
        submission.save()

        return JsonResponse({
            "status": "success",
            "message": "تم تصحيح الواجب بنجاح."
        })

    except (ValueError, TypeError, json.JSONDecodeError):
        return JsonResponse({"message": "Invalid grading data."}, status=400)

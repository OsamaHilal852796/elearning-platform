from django.urls import path
from . import views, auth_views, quiz_views

urlpatterns = [
    path('', views.home, name='api_home'),

    # Courses
    path('courses/', views.courses_list, name='courses_list'),
    path('courses/add/', views.add_course, name='add_course'),
    path('courses/<int:course_id>/update/', views.update_course, name='update_course'),
    path('courses/<int:course_id>/delete/', views.delete_course, name='delete_course'),

    # Lessons
    path('courses/<int:course_id>/lessons/', views.course_lessons, name='course_lessons'),
    path('courses/<int:course_id>/lessons/add/', views.add_lesson, name='add_lesson'),
    path('lessons/<int:lesson_id>/update/', views.update_lesson, name='update_lesson'),
    path('lessons/<int:lesson_id>/delete/', views.delete_lesson, name='delete_lesson'),

    # Enrollment
    path('courses/<int:course_id>/enroll/', views.enroll_course, name='enroll_course'),
    path('my-courses/', views.my_courses, name='my_courses'),

    path('courses/<int:course_id>/students/', views.instructor_course_students, name='instructor_course_students'),
    path('courses/<int:course_id>/progress/instructor/', views.instructor_course_progress, name='instructor_course_progress'),
    path('courses/<int:course_id>/statistics/instructor/', views.instructor_course_statistics, name='instructor_course_statistics'),
    path('courses/<int:course_id>/reviews/instructor/', views.instructor_course_reviews, name='instructor_course_reviews'),
    # Progress
    path('courses/<int:course_id>/progress/', views.course_progress, name='course_progress'),
    path('lessons/<int:lesson_id>/complete/', views.complete_lesson, name='complete_lesson'),

    # Reviews
    path('courses/<int:course_id>/reviews/', views.course_reviews, name='course_reviews'),
    path('courses/<int:course_id>/reviews/add/', views.add_review, name='add_review'),

    # Certificates
    path('courses/<int:course_id>/certificate/', views.issue_certificate, name='issue_certificate'),
    path('courses/<int:course_id>/certificate/issue/', views.issue_certificate, name='issue_certificate_alias'),
    path('my-certificates/', views.my_certificates, name='my_certificates'),

    # Quizzes
    path('courses/<int:course_id>/quiz/', quiz_views.get_course_quiz, name='get_course_quiz'),
    path('courses/<int:course_id>/quiz/submit/', quiz_views.submit_quiz, name='submit_quiz'),
    path('courses/<int:course_id>/quiz/attempts/', quiz_views.my_quiz_attempts, name='my_quiz_attempts'),
    path('courses/<int:course_id>/quiz/results/', quiz_views.instructor_quiz_results, name='instructor_quiz_results'),
    path('courses/<int:course_id>/quiz/manage/', quiz_views.create_or_update_quiz, name='manage_quiz'),
    path('courses/<int:course_id>/quiz/questions/add/', quiz_views.add_quiz_question, name='add_quiz_question'),
    path('courses/<int:course_id>/quiz/questions/', quiz_views.instructor_quiz_questions, name='instructor_quiz_questions'),
    path('courses/<int:course_id>/quiz/questions/<int:question_id>/update/', quiz_views.update_quiz_question, name='update_quiz_question'),
    path('courses/<int:course_id>/quiz/questions/<int:question_id>/delete/', quiz_views.delete_quiz_question, name='delete_quiz_question'),

    # Notifications
    path('notifications/', views.student_notifications, name='student_notifications'),
    path('notifications/<int:notification_id>/read/', views.mark_notification_read, name='mark_notification_read'),

    # Assignments
    path('courses/<int:course_id>/assignments/', views.assignment_list, name='assignment_list'),
    path('assignments/<int:assignment_id>/submit/', views.submit_assignment, name='submit_assignment'),
    path('assignments/<int:assignment_id>/submissions/', views.instructor_assignment_submissions, name='instructor_assignment_submissions'),
    path('assignment-submissions/<int:submission_id>/grade/', views.grade_assignment_submission, name='grade_assignment_submission'),

    # Authentication
    path('auth/register/', auth_views.register, name='register'),
    path('auth/login/', auth_views.user_login, name='login'),
    path('auth/logout/', auth_views.user_logout, name='logout'),
    path('auth/me/', auth_views.current_user, name='current_user'),
    path('auth/profile/', auth_views.update_profile, name='update_profile'),
]

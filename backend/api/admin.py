from django.contrib import admin
from .models import (
    UserProfile,
    Category,
    Course,
    Lesson,
    Enrollment,
    LessonProgress,
    Review,
    Certificate,
)

admin.site.register(UserProfile)
admin.site.register(Category)
admin.site.register(Course)
admin.site.register(Lesson)
admin.site.register(Enrollment)
admin.site.register(LessonProgress)
admin.site.register(Review)
admin.site.register(Certificate)
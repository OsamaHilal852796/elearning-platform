import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import UserProfile, Category, Course, Lesson


# البحث عن مدرس موجود بالفعل
instructor_profile = (
    UserProfile.objects
    .filter(role='instructor')
    .select_related('user')
    .first()
)

if not instructor_profile:
    print('❌ مفيش حساب مدرس موجود. أنشئ حساب مدرس الأول.')
    raise SystemExit

instructor = instructor_profile.user


# الكورسات والدروس
courses_data = [
    {
        'title': 'HTML & CSS للمبتدئين',
        'description': 'تعلم تصميم صفحات الويب من الصفر باستخدام HTML و CSS.',
        'category': 'Web Development',
        'price': '0',
        'thumbnail': '',
        'lessons': [
            {
                'title': 'Introduction to HTML',
                'description': 'مقدمة عن HTML وكيفية إنشاء أول صفحة ويب.',
                'video_url': 'https://www.youtube.com/watch?v=kUMe1FH4CHE',
            },
            {
                'title': 'HTML Elements and Tags',
                'description': 'تعلم أهم عناصر ووسوم HTML.',
                'video_url': 'https://www.youtube.com/watch?v=kUMe1FH4CHE',
            },
            {
                'title': 'Introduction to CSS',
                'description': 'تعلم تنسيق صفحات الويب باستخدام CSS.',
                'video_url': 'https://www.youtube.com/watch?v=OXGznpKZ_sA',
            },
        ],
    },
    {
        'title': 'Python Programming',
        'description': 'تعلم لغة Python من البداية حتى كتابة البرامج.',
        'category': 'Programming',
        'price': '0',
        'thumbnail': '',
        'lessons': [
            {
                'title': 'Introduction to Python',
                'description': 'مقدمة عن لغة Python واستخداماتها.',
                'video_url': 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
            },
            {
                'title': 'Python Variables',
                'description': 'تعلم المتغيرات وأنواع البيانات.',
                'video_url': 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
            },
            {
                'title': 'Python Functions',
                'description': 'تعلم إنشاء واستخدام الدوال.',
                'video_url': 'https://www.youtube.com/watch?v=rfscVS0vtbw',
            },
        ],
    },
    {
        'title': 'JavaScript للمبتدئين',
        'description': 'تعلم JavaScript لإضافة التفاعل إلى مواقع الويب.',
        'category': 'Web Development',
        'price': '0',
        'thumbnail': '',
        'lessons': [
            {
                'title': 'JavaScript Introduction',
                'description': 'مقدمة عن JavaScript.',
                'video_url': 'https://www.youtube.com/watch?v=W6NZfCO5SIk',
            },
            {
                'title': 'JavaScript Variables',
                'description': 'تعلم المتغيرات في JavaScript.',
                'video_url': 'https://www.youtube.com/watch?v=W6NZfCO5SIk',
            },
            {
                'title': 'JavaScript Functions',
                'description': 'تعلم الدوال في JavaScript.',
                'video_url': 'https://www.youtube.com/watch?v=W6NZfCO5SIk',
            },
        ],
    },
]


created_courses = 0
created_lessons = 0

for item in courses_data:

    category, _ = Category.objects.get_or_create(
        name=item['category']
    )

    course, course_created = Course.objects.get_or_create(
        title=item['title'],
        instructor=instructor,
        defaults={
            'description': item['description'],
            'category': category,
            'price': item['price'],
            'thumbnail': item['thumbnail'],
            'status': 'published',
        }
    )

    if course_created:
        created_courses += 1
        print(f'✅ تم إنشاء الكورس: {course.title}')

    for index, lesson_data in enumerate(item['lessons'], start=1):

        lesson, lesson_created = Lesson.objects.get_or_create(
            course=course,
            title=lesson_data['title'],
            defaults={
                'description': lesson_data['description'],
                'video_url': lesson_data['video_url'],
                'order': index,
            }
        )

        if lesson_created:
            created_lessons += 1
            print(f'   ✅ تم إضافة الدرس: {lesson.title}')


print('\n================================')
print('🎉 انتهت إضافة البيانات بنجاح!')
print(f'الكورسات الجديدة: {created_courses}')
print(f'الدروس الجديدة: {created_lessons}')
print('================================')
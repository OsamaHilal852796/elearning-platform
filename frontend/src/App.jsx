import NotificationsBell from "./NotificationsBell";
import { useEffect, useState } from 'react'
import './App.css'
import InstructorDashboard from './InstructorDashboard'
import AuthPage from './AuthPage'
import StudentAssignments from './StudentAssignments'
import InstructorAssignments from './InstructorAssignments'

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api')

function getYoutubeEmbedUrl(url) {
  if (!url) return ''

  try {
    const videoUrl = new URL(url)
    let videoId = ''

    if (videoUrl.hostname.includes('youtu.be')) {
      videoId = videoUrl.pathname.slice(1)
    } else if (videoUrl.hostname.includes('youtube.com')) {
      videoId =
        videoUrl.searchParams.get('v') ||
        videoUrl.pathname.split('/').filter(Boolean).pop()
    }

    if (!videoId) return ''

    return `https://www.youtube.com/embed/${videoId}`
  } catch {
    return ''
  }
}

function getCourseIcon(category = '') {
  const value = category.toLowerCase()

  if (value.includes('programming')) return '💻'
  if (value.includes('web')) return '🌐'
  if (value.includes('design')) return '🎨'
  if (value.includes('business')) return '📊'
  if (value.includes('artificial') || value.includes('ai')) return '🤖'

  return '🎓'
}

function getCourseBackground(category = '') {
  const value = category.toLowerCase()

  if (value.includes('programming')) {
    return 'linear-gradient(135deg, #2563eb, #1e40af)'
  }

  if (value.includes('web')) {
    return 'linear-gradient(135deg, #0891b2, #155e75)'
  }

  if (value.includes('design')) {
    return 'linear-gradient(135deg, #9333ea, #581c87)'
  }

  if (value.includes('business')) {
    return 'linear-gradient(135deg, #059669, #065f46)'
  }

  return 'linear-gradient(135deg, #6366f1, #3730a3)'
}

function App() {
  const [apiData, setApiData] = useState(null)
  const [apiError, setApiError] = useState(false)

  const [courses, setCourses] = useState([])
  const [coursesLoading, setCoursesLoading] = useState(true)
  const [coursesError, setCoursesError] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileData, setProfileData] = useState({
    phone: '',
    bio: '',
    profile_image: ''
  })
  const [profileMessage, setProfileMessage] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)

  const [selectedCourse, setSelectedCourse] = useState(null)
  const [lessons, setLessons] = useState([])
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [lessonsLoading, setLessonsLoading] = useState(false)
  const [lessonsError, setLessonsError] = useState(false)

  const [showInstructorDashboard, setShowInstructorDashboard] = useState(false)

  const [showAuthPage, setShowAuthPage] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [currentUser, setCurrentUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  // Student enrollments
  const [myCourses, setMyCourses] = useState([])
  const [myCoursesLoading, setMyCoursesLoading] = useState(false)
  const [showMyCourses, setShowMyCourses] = useState(false)
  const [enrollmentLoading, setEnrollmentLoading] = useState(false)
  const [enrollmentMessage, setEnrollmentMessage] = useState('')
  const [enrolledCourseIds, setEnrolledCourseIds] = useState([])

  // Student lesson progress
  const [courseProgress, setCourseProgress] = useState(null)
  const [progressLoading, setProgressLoading] = useState(false)
  const [completingLesson, setCompletingLesson] = useState(false)
  const [progressMessage, setProgressMessage] = useState('')

  // Course reviews
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [averageRating, setAverageRating] = useState(0)
  const [totalReviews, setTotalReviews] = useState(0)
  const [selectedRating, setSelectedRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewMessage, setReviewMessage] = useState('')

  // Course certificates
  const [certificate, setCertificate] = useState(null)
  const [certificateLoading, setCertificateLoading] = useState(false)
  const [certificateMessage, setCertificateMessage] = useState('')

  // Course quiz
  const [quiz, setQuiz] = useState(null)
  const [quizLoading, setQuizLoading] = useState(false)
  const [quizError, setQuizError] = useState('')
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizSubmitting, setQuizSubmitting] = useState(false)
  const [quizResult, setQuizResult] = useState(null)
  const [quizAttempts, setQuizAttempts] = useState([])
  const [quizAttemptsLoading, setQuizAttemptsLoading] = useState(false)
  const [quizAttemptsError, setQuizAttemptsError] = useState('')

  useEffect(() => {
    fetch(`${API}/`, {
      credentials: 'include'
    })
      .then((response) => {
        if (!response.ok) throw new Error('API connection failed')
        return response.json()
      })
      .then((data) => {
        setApiData(data)
        setApiError(false)
      })
      .catch((error) => {
        console.error(error)
        setApiError(true)
      })

    loadCourses()
    checkCurrentUser()
  }, [])

  const checkCurrentUser = async () => {
    try {
      const response = await fetch(`${API}/auth/me/`, {
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('User session check failed')
      }

      const data = await response.json()

      if (data.authenticated) {
        setCurrentUser(data.user)

        if (data.user.role === 'student') {
          const coursesResponse = await fetch(`${API}/my-courses/`, {
            credentials: 'include'
          })

          if (coursesResponse.ok) {
            const coursesData = await coursesResponse.json()
            const studentCourses = Array.isArray(coursesData.courses)
              ? coursesData.courses
              : []

            setMyCourses(studentCourses)
            setEnrolledCourseIds(studentCourses.map((course) => course.id))
          }
        }
      } else {
        setCurrentUser(null)
      }
    } catch (error) {
      console.error('Authentication check error:', error)
      setCurrentUser(null)
    } finally {
      setAuthLoading(false)
    }
  }

  const loadCourses = () => {
    setCoursesLoading(true)
    setCoursesError(false)

    fetch(`${API}/courses/`, {
      credentials: 'include'
    })
      .then((response) => {
        if (!response.ok) throw new Error('Courses loading failed')
        return response.json()
      })
      .then((data) => {
        setCourses(Array.isArray(data.courses) ? data.courses : [])
      })
      .catch((error) => {
        console.error(error)
        setCoursesError(true)
      })
      .finally(() => {
        setCoursesLoading(false)
      })
  }

  const loadMyCourses = async () => {
    if (!currentUser) return

    setMyCoursesLoading(true)

    try {
      const response = await fetch(`${API}/my-courses/`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Could not load your courses')
      }

      const studentCourses = Array.isArray(data.courses)
        ? data.courses
        : []

      setMyCourses(studentCourses)
      setEnrolledCourseIds(studentCourses.map((course) => course.id))
    } catch (error) {
      console.error(error)
      alert(error.message || 'حدث خطأ أثناء تحميل كورساتك')
    } finally {
      setMyCoursesLoading(false)
    }
  }

  const loadCourseProgress = async (courseId) => {
    if (!currentUser || currentUser.role !== 'student') {
      setCourseProgress(null)
      return null
    }

    setProgressLoading(true)

    try {
      const response = await fetch(`${API}/courses/${courseId}/progress/`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        setCourseProgress(null)
        return null
      }

      setCourseProgress(data)
      return data
    } catch (error) {
      console.error('Progress loading error:', error)
      setCourseProgress(null)
      return null
    } finally {
      setProgressLoading(false)
    }
  }

  const loadCourseReviews = async (courseId) => {
    setReviewsLoading(true)
    setReviews([])
    setAverageRating(0)
    setTotalReviews(0)
    setReviewMessage('')

    try {
      const response = await fetch(`${API}/courses/${courseId}/reviews/`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'تعذر تحميل التقييمات')
      }

      setReviews(Array.isArray(data.reviews) ? data.reviews : [])
      setAverageRating(Number(data.average_rating) || 0)
      setTotalReviews(Number(data.total_reviews) || 0)
    } catch (error) {
      console.error('Reviews loading error:', error)
      setReviewMessage('تعذر تحميل التقييمات حاليًا.')
    } finally {
      setReviewsLoading(false)
    }
  }

  const submitReview = async () => {
    if (!selectedCourse || reviewSubmitting) return

    if (!currentUser) {
      openAuth('login')
      return
    }

    if (currentUser.role !== 'student') {
      setReviewMessage('التقييم متاح لحسابات الطلاب فقط.')
      return
    }

    if (!isEnrolled) {
      setReviewMessage('يجب الاشتراك في الكورس قبل تقييمه.')
      return
    }

    setReviewSubmitting(true)
    setReviewMessage('')

    try {
      const response = await fetch(
        `${API}/courses/${selectedCourse.id}/reviews/add/`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            rating: selectedRating,
            comment: reviewComment.trim()
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error ||
          data.message ||
          'تعذر إرسال التقييم'
        )
      }

      setReviewMessage('✅ تم إرسال تقييمك بنجاح.')
      setReviewComment('')
      setSelectedRating(5)

      await loadCourseReviews(selectedCourse.id)
      setReviewMessage('✅ تم إرسال تقييمك بنجاح.')
    } catch (error) {
      console.error('Review submission error:', error)
      setReviewMessage(error.message || 'حدث خطأ أثناء إرسال التقييم.')
    } finally {
      setReviewSubmitting(false)
    }
  }

  // Load an already-issued certificate for the selected course.
  const loadCourseCertificate = async (courseId) => {
    if (!currentUser || currentUser.role !== 'student') {
      setCertificate(null)
      return
    }

    setCertificateLoading(true)
    setCertificateMessage('')

    try {
      const response = await fetch(`${API}/my-certificates/`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'تعذر تحميل الشهادات')
      }

      const certificates = Array.isArray(data.certificates)
        ? data.certificates
        : []

      const foundCertificate = certificates.find(
        (item) => Number(item.course_id) === Number(courseId)
      )

      setCertificate(foundCertificate || null)
    } catch (error) {
      console.error('Certificate loading error:', error)
      setCertificateMessage(error.message || 'تعذر تحميل الشهادة.')
    } finally {
      setCertificateLoading(false)
    }
  }

  // Issue a certificate after all lessons are completed.
  const issueCertificate = async () => {
    if (!selectedCourse || certificateLoading) return

    if (!currentUser) {
      openAuth('login')
      return
    }

    if (currentUser.role !== 'student') {
      setCertificateMessage('إصدار الشهادات متاح للطلاب فقط.')
      return
    }

    if (!isEnrolled) {
      setCertificateMessage('يجب الاشتراك في الكورس أولًا.')
      return
    }

    if (
      !courseProgress ||
      courseProgress.total_lessons === 0 ||
      courseProgress.completed_lessons < courseProgress.total_lessons
    ) {
      setCertificateMessage('يجب إكمال جميع دروس الكورس أولًا.')
      return
    }

    setCertificateLoading(true)
    setCertificateMessage('')

    try {
      const response = await fetch(
        `${API}/courses/${selectedCourse.id}/certificate/issue/`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({})
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'تعذر إصدار الشهادة')
      }

      setCertificate(data.certificate)
      setCertificateMessage(`✅ ${data.message}`)
    } catch (error) {
      console.error('Certificate issue error:', error)
      setCertificateMessage(error.message || 'حدث خطأ أثناء إصدار الشهادة.')
    } finally {
      setCertificateLoading(false)
    }
  }

  // Open a printable certificate in a separate window.
  const printCertificate = () => {
    if (!certificate || !selectedCourse || !currentUser) return

    const issuedDate = certificate.issued_at
      ? new Date(certificate.issued_at).toLocaleDateString('ar-EG')
      : new Date().toLocaleDateString('ar-EG')

    const printWindow = window.open('', '_blank', 'width=1000,height=750')

    if (!printWindow) {
      alert('يرجى السماح بفتح النوافذ المنبثقة لطباعة الشهادة.')
      return
    }

    const studentName = certificate.student || currentUser.username
    const courseName = certificate.course || selectedCourse.title
    const certificateCode = certificate.certificate_code || ''

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <title>شهادة إتمام الكورس</title>
        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 30px;
            font-family: Tahoma, Arial, sans-serif;
            background: #f1f5f9;
            color: #172033;
          }

          .certificate {
            max-width: 1000px;
            min-height: 650px;
            margin: 20px auto;
            padding: 55px 45px;
            background: #fff;
            border: 12px double #c49a35;
            text-align: center;
            position: relative;
          }

          .certificate::before {
            content: "";
            position: absolute;
            inset: 12px;
            border: 1px solid #d6b65c;
            pointer-events: none;
          }

          .logo {
            color: #2563eb;
            font-size: 25px;
            font-weight: bold;
          }

          .subtitle {
            color: #64748b;
            font-size: 16px;
            margin-top: 10px;
          }

          h1 {
            color: #b38728;
            font-size: 48px;
            margin: 45px 0 25px;
          }

          .intro {
            font-size: 21px;
            line-height: 2;
          }

          .student {
            font-size: 38px;
            font-weight: bold;
            color: #1e40af;
            margin: 20px 0;
          }

          .course {
            font-size: 28px;
            font-weight: bold;
            color: #0f172a;
            margin: 20px 0;
          }

          .footer {
            display: flex;
            justify-content: space-between;
            gap: 20px;
            margin-top: 65px;
            padding: 0 25px;
            font-size: 14px;
          }

          .code {
            margin-top: 35px;
            color: #475569;
            font-size: 13px;
          }

          @media print {
            body {
              background: #fff;
              padding: 0;
            }

            .certificate {
              margin: 0 auto;
              min-height: 95vh;
              max-width: none;
              break-inside: avoid;
            }

            @page {
              size: landscape;
              margin: 10mm;
            }
          }
        </style>
      </head>
      <body>
        <div class="certificate">
          <div class="logo">EduPlatform</div>
          <div class="subtitle">منصتك التعليمية للتعلم والتطوير</div>

          <h1>شهادة إتمام كورس</h1>

          <p class="intro">
            تشهد منصة EduPlatform بأن الطالب / الطالبة
          </p>

          <div class="student">${escapeHtml(studentName)}</div>

          <p class="intro">
            قد أتم بنجاح جميع دروس الكورس التعليمي
          </p>

          <div class="course">${escapeHtml(courseName)}</div>

          <p class="intro">
            مع تمنياتنا له بمزيد من النجاح والتقدم.
          </p>

          <div class="footer">
            <div>تاريخ الإصدار: ${escapeHtml(issuedDate)}</div>
            <div>EduPlatform</div>
          </div>

          <div class="code">
            رقم الشهادة: ${escapeHtml(certificateCode)}
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `)

    printWindow.document.close()
  }

  const completeSelectedLesson = async () => {
    if (!selectedLesson || completingLesson) return

    setCompletingLesson(true)
    setProgressMessage('')

    try {
      const response = await fetch(
        `${API}/lessons/${selectedLesson.id}/complete/`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({})
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'تعذر تسجيل إكمال الدرس')
      }

      setProgressMessage('✅ تم تسجيل إكمال الدرس بنجاح')

      if (selectedCourse) {
        const updatedProgress = await loadCourseProgress(selectedCourse.id)

        if (
          updatedProgress &&
          updatedProgress.total_lessons > 0 &&
          updatedProgress.completed_lessons === updatedProgress.total_lessons
        ) {
          await loadCourseCertificate(selectedCourse.id)
        }
      }
    } catch (error) {
      console.error(error)
      setProgressMessage(error.message || 'حدث خطأ أثناء تسجيل التقدم')
    } finally {
      setCompletingLesson(false)
    }
  }

  const openMyCourses = async () => {
    if (!currentUser) {
      openAuth('login')
      return
    }

    if (currentUser.role !== 'student') {
      alert('صفحة كورساتي متاحة للطلاب فقط')
      return
    }

    setSelectedCourse(null)
    setShowInstructorDashboard(false)
    setShowMyCourses(true)

    await loadMyCourses()

    setTimeout(() => {
      document.getElementById('my-courses')?.scrollIntoView({
        behavior: 'smooth'
      })
    }, 100)
  }

  const enrollInCourse = async () => {
    if (!currentUser) {
      openAuth('login')
      return
    }

    if (currentUser.role !== 'student') {
      setEnrollmentMessage('الاشتراك في الكورسات متاح لحسابات الطلاب فقط.')
      return
    }

    if (!selectedCourse || enrollmentLoading) return

    setEnrollmentLoading(true)
    setEnrollmentMessage('')

    try {
      const response = await fetch(
        `${API}/courses/${selectedCourse.id}/enroll/`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({})
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'حدث خطأ أثناء الاشتراك')
      }

      setEnrollmentMessage(data.message || 'تم الاشتراك بنجاح')

      setEnrolledCourseIds((previous) => {
        if (previous.includes(selectedCourse.id)) return previous
        return [...previous, selectedCourse.id]
      })

      await loadMyCourses()
      await loadCourseProgress(selectedCourse.id)
    } catch (error) {
      console.error(error)
      setEnrollmentMessage(error.message || 'تعذر الاشتراك في الكورس')
    } finally {
      setEnrollmentLoading(false)
    }
  }

  const loadLessons = async (courseId) => {
    const response = await fetch(
      `${API}/courses/${courseId}/lessons/`,
      {
        credentials: 'include'
      }
    )

    if (!response.ok) {
      throw new Error('Lessons loading failed')
    }

    const data = await response.json()
    return Array.isArray(data.lessons) ? data.lessons : []
  }

  const loadCourseQuiz = async (courseId) => {
    setQuizLoading(true)
    setQuizError('')
    setQuiz(null)
    setQuizAnswers({})
    setQuizResult(null)

    try {
      const response = await fetch(`${API}/courses/${courseId}/quiz/`, {
        credentials: 'include'
      })

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) {
        throw new Error(`استجابة غير صحيحة من السيرفر (HTTP ${response.status}).`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذر تحميل الاختبار.')
      }

      setQuiz(data.quiz || null)

      if (!data.quiz) {
        setQuizError('لا يوجد اختبار متاح لهذا الكورس حاليًا.')
      }
    } catch (error) {
      console.error('Quiz loading error:', error)
      setQuizError(error.message || 'حدث خطأ أثناء تحميل الاختبار.')
    } finally {
      setQuizLoading(false)
    }
  }

  const loadCourseQuizAttempts = async (courseId) => {
    setQuizAttemptsLoading(true)
    setQuizAttemptsError('')

    try {
      const response = await fetch(
        `${API}/courses/${courseId}/quiz/attempts/`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load attempts.')
      }

      setQuizAttempts(Array.isArray(data.attempts) ? data.attempts : [])
    } catch (error) {
      console.error('Quiz attempts error:', error)
      setQuizAttemptsError(error.message)
    } finally {
      setQuizAttemptsLoading(false)
    }
  }

  const submitCourseQuiz = async () => {
    if (!selectedCourse || !quiz || quizSubmitting) return

    const unanswered = quiz.questions.filter(
      (question) => !quizAnswers[question.id]
    )

    if (unanswered.length > 0) {
      setQuizError('من فضلك أجب عن جميع الأسئلة أولًا.')
      return
    }

    setQuizSubmitting(true)
    setQuizError('')

    try {
      const response = await fetch(
        `${API}/courses/${selectedCourse.id}/quiz/submit/`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            answers: quizAnswers
          })
        }
      )

      const contentType = response.headers.get('content-type') || ''

      if (!contentType.includes('application/json')) {
        throw new Error(`استجابة غير صحيحة من السيرفر (HTTP ${response.status}).`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذر إرسال إجابات الاختبار.')
      }

      setQuizResult(data.result)
      await loadCourseQuizAttempts(selectedCourse.id)
    } catch (error) {
      console.error('Quiz submission error:', error)
      setQuizError(error.message || 'حدث خطأ أثناء إرسال الإجابات.')
    } finally {
      setQuizSubmitting(false)
    }
  }

  const openCourse = async (course) => {
    setSelectedCourse(course)
    setShowMyCourses(false)
    setLessons([])
    setSelectedLesson(null)
    setCourseProgress(null)
    setProgressMessage('')
    setProgressLoading(false)
    setLessonsLoading(true)
    setLessonsError(false)
    setEnrollmentMessage('')
    setShowInstructorDashboard(false)

    setReviews([])
    setAverageRating(0)
    setTotalReviews(0)
    setReviewComment('')
    setSelectedRating(5)
    setReviewMessage('')

    setCertificate(null)
    setCertificateMessage('')

    loadCourseReviews(course.id)

    if (currentUser?.role === 'student') {
      loadCourseCertificate(course.id)
      loadCourseQuiz(course.id)
      loadCourseQuizAttempts(course.id)
    }

    try {
      const courseLessons = await loadLessons(course.id)
      setLessons(courseLessons)

      const firstLessonWithVideo = courseLessons.find(
        (lesson) => getYoutubeEmbedUrl(lesson.video_url)
      )

      setSelectedLesson(firstLessonWithVideo || courseLessons[0] || null)

      if (currentUser?.role === 'student') {
        await loadCourseProgress(course.id)
      }
    } catch (error) {
      console.error(error)
      setLessonsError(true)
    } finally {
      setLessonsLoading(false)
    }

    setTimeout(() => {
      document.getElementById('course-details')?.scrollIntoView({
        behavior: 'smooth'
      })
    }, 100)
  }

  const refreshLessons = async () => {
    if (!selectedCourse) return

    try {
      const updatedLessons = await loadLessons(selectedCourse.id)

      setLessons(updatedLessons)

      if (selectedLesson) {
        const updatedSelectedLesson = updatedLessons.find(
          (lesson) => lesson.id === selectedLesson.id
        )

        setSelectedLesson(updatedSelectedLesson || updatedLessons[0] || null)
      } else {
        setSelectedLesson(updatedLessons[0] || null)
      }
    } catch (error) {
      console.error(error)
      setLessonsError(true)
    }
  }

  const selectLesson = (lesson) => {
    setSelectedLesson(lesson)
    setProgressMessage('')

    setTimeout(() => {
      document.getElementById('video-player')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
    }, 100)
  }

  const goToPreviousLesson = () => {
    if (!selectedLesson) return

    const currentIndex = lessons.findIndex(
      (lesson) => lesson.id === selectedLesson.id
    )

    if (currentIndex > 0) {
      selectLesson(lessons[currentIndex - 1])
    }
  }

  const goToNextLesson = () => {
    if (!selectedLesson) return

    const currentIndex = lessons.findIndex(
      (lesson) => lesson.id === selectedLesson.id
    )

    if (currentIndex < lessons.length - 1) {
      selectLesson(lessons[currentIndex + 1])
    }
  }

  const closeCourse = () => {
    setSelectedCourse(null)
    setLessons([])
    setSelectedLesson(null)
    setCourseProgress(null)
    setProgressMessage('')
    setShowInstructorDashboard(false)
    setEnrollmentMessage('')
    setReviews([])
    setReviewMessage('')
    setCertificate(null)
    setCertificateMessage('')
  }

  const openAuth = (mode) => {
    setAuthMode(mode)
    setShowAuthPage(true)
    setSelectedCourse(null)
    setShowMyCourses(false)
  }

  const handleLogin = async (user) => {
    setCurrentUser(user)
    setShowAuthPage(false)
    setMyCourses([])
    setEnrolledCourseIds([])
    setCourseProgress(null)

    if (user.role === 'student') {
      try {
        const response = await fetch(`${API}/my-courses/`, {
          credentials: 'include'
        })

        if (response.ok) {
          const data = await response.json()
          const studentCourses = Array.isArray(data.courses)
            ? data.courses
            : []

          setMyCourses(studentCourses)
          setEnrolledCourseIds(studentCourses.map((course) => course.id))
        }
      } catch (error) {
        console.error(error)
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLogout = async () => {
    try {
      await fetch(`${API}/auth/logout/`, {
        method: 'POST',
        credentials: 'include'
      })
    } catch (error) {
      console.error(error)
    }

    setCurrentUser(null)
    setSelectedCourse(null)
    setShowInstructorDashboard(false)
    setShowMyCourses(false)
    setMyCourses([])
    setEnrolledCourseIds([])
    setCourseProgress(null)
    setProgressMessage('')
    setReviews([])
    setReviewMessage('')
    setCertificate(null)
    setCertificateMessage('')
  }

  const currentLessonIndex = selectedLesson
    ? lessons.findIndex((lesson) => lesson.id === selectedLesson.id)
    : -1

  const videoEmbedUrl = selectedLesson
    ? getYoutubeEmbedUrl(selectedLesson.video_url)
    : ''

  const isEnrolled = selectedCourse
    ? enrolledCourseIds.includes(selectedCourse.id)
    : false

  const completedLessonIds = courseProgress?.lessons
    ? courseProgress.lessons
        .filter((lesson) => lesson.completed)
        .map((lesson) => lesson.id)
    : []

  const selectedLessonCompleted = selectedLesson
    ? completedLessonIds.includes(selectedLesson.id)
    : false

  const filteredCourses = courses.filter((course) => {
    const term = searchTerm.trim().toLowerCase()
    const matchesSearch = !term || [
      course.title,
      course.description,
      course.category,
      course.instructor
    ].some((value) => String(value || '').toLowerCase().includes(term))

    const categoryName = String(course.category || '')
    const matchesCategory =
      categoryFilter === 'all' || categoryName === categoryFilter

    return matchesSearch && matchesCategory
  })

  const availableCategories = [...new Set(
    courses.map((course) => course.category).filter(Boolean)
  )]

  const loadProfile = async () => {
    try {
      const response = await fetch(`${API}/auth/profile/`, {
        credentials: 'include'
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'تعذر تحميل الملف الشخصي')

      setProfileData({
        phone: data.phone || '',
        bio: data.bio || '',
        profile_image: data.profile_image || ''
      })
      setProfileMessage('')
      setProfileOpen(true)
    } catch (error) {
      setProfileMessage(error.message)
      setProfileOpen(true)
    }
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setProfileSaving(true)
    setProfileMessage('')

    try {
      const response = await fetch(`${API}/auth/profile/`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData)
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'فشل حفظ البيانات')

      setProfileMessage('تم حفظ الملف الشخصي بنجاح')
      if (data.user) setCurrentUser(data.user)
    } catch (error) {
      setProfileMessage(error.message)
    } finally {
      setProfileSaving(false)
    }
  }
  const hasReviewed = currentUser
    ? reviews.some((review) => review.student === currentUser.username)
    : false

  const courseCompleted = Boolean(
    courseProgress &&
    courseProgress.total_lessons > 0 &&
    courseProgress.completed_lessons === courseProgress.total_lessons
  )

  if (showAuthPage) {
    return (
      <AuthPage
        key={authMode}
        startWithRegister={authMode === 'register'}
        onLogin={handleLogin}
        onBack={() => setShowAuthPage(false)}
      />
    )
  }

  return (
    <div className="app" dir="rtl">

      {/* Navbar */}
      <nav className="navbar">
        <div className="container nav-content">

          <a href="#home" className="brand">
            <span className="brand-icon">E</span>
            Edu<span>Platform</span>
          </a>

          <div className="nav-links">
            <a href="#home">الرئيسية</a>
            <a href="#courses">الكورسات</a>
            <a href="#categories">التخصصات</a>
            <a href="#about">من نحن</a>

            {currentUser?.role === 'student' && (
              <button
                type="button"
                onClick={openMyCourses}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#2563eb',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: 'inherit'
                }}
              >
                كورساتي
              </button>
            )}
          </div>

          {currentUser?.role === "student" && <NotificationsBell />}
    <div className="nav-buttons">
            {authLoading ? (
              <span>⏳ جاري التحقق...</span>
            ) : currentUser ? (
              <>
                <span style={{ fontWeight: 'bold', color: '#2563eb' }}>
                  👤 {currentUser.username}
                </span>
                <button
                  type="button"
                  className="login-btn"
                  onClick={loadProfile}
                >
                  الملف الشخصي
                </button>

                <button className="login-btn" onClick={handleLogout}>
                  تسجيل الخروج
                </button>
              </>
            ) : (
              <>
                <button
                  className="login-btn"
                  onClick={() => openAuth('login')}
                >
                  تسجيل الدخول
                </button>

                <button
                  className="register-btn"
                  onClick={() => openAuth('register')}
                >
                  إنشاء حساب
                </button>
              </>
            )}
          </div>

        </div>
      </nav>

      {/* Hero */}
      <section className="hero-section" id="home">
        <div className="container hero-content">

          <div className="hero-text">

            <span className="hero-label">
              🚀 ابدأ رحلتك التعليمية اليوم
            </span>

            <h1>
              تعلم مهارات جديدة
              <br />
              واصنع <span>مستقبلك</span>
            </h1>

            <p>
              منصة تعليمية متكاملة تساعدك على تطوير مهاراتك
              واكتساب المعرفة من خلال مجموعة متنوعة من
              الكورسات التعليمية.
            </p>

            <div className="hero-buttons">
              <a href="#courses" className="primary-btn">
                استكشف الكورسات ←
              </a>

              <a href="#about" className="secondary-btn">
                اكتشف المزيد
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>+500</strong>
                <span>طالب</span>
              </div>

              <div>
                <strong>+50</strong>
                <span>كورس</span>
              </div>

              <div>
                <strong>+20</strong>
                <span>مدرس</span>
              </div>
            </div>

            <div style={{ marginTop: '25px', fontSize: '14px' }}>

              {apiData && (
                <div style={{ color: 'green' }}>
                  <strong>✅ متصل بنجاح مع Django</strong>
                  <p>{apiData.message}</p>
                </div>
              )}

              {apiError && (
                <div style={{ color: 'red' }}>
                  ❌ تعذر الاتصال بـ Django
                </div>
              )}

              {!apiData && !apiError && (
                <div>⏳ جاري الاتصال بالسيرفر...</div>
              )}

            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-card">
              <div className="hero-illustration">🎓</div>
              <h3>مستقبلك يبدأ من هنا</h3>
              <p>تعلم، تطور، وحقق أهدافك</p>

              <div className="learning-progress">
                <span>رحلتك التعليمية</span>
                <strong>80%</strong>
                <div className="progress-bar">
                  <div></div>
                </div>
              </div>
            </div>

            <div className="floating-card">
              ⭐ تعلم بذكاء
            </div>
          </div>

        </div>
      </section>

      {/* Categories */}
      <section className="categories-section" id="categories">
        <div className="container">

          <div className="section-heading">
            <span>التخصصات</span>
            <h2>اكتشف مجالات التعلم</h2>
            <p>اختر المجال المناسب وابدأ رحلتك التعليمية</p>
          </div>

          <div className="categories-grid">
            <div className="category-card">
              <span>💻</span>
              <h3>البرمجة</h3>
              <p>تعلم لغات البرمجة</p>
            </div>

            <div className="category-card">
              <span>🤖</span>
              <h3>الذكاء الاصطناعي</h3>
              <p>اكتشف عالم AI</p>
            </div>

            <div className="category-card">
              <span>🎨</span>
              <h3>التصميم</h3>
              <p>تعلم التصميم الإبداعي</p>
            </div>

            <div className="category-card">
              <span>📊</span>
              <h3>إدارة الأعمال</h3>
              <p>طور مهاراتك المهنية</p>
            </div>
          </div>

        </div>
      </section>

      {/* Courses */}
      <section className="courses-section" id="courses">
        <div className="container">

          <div className="section-heading">
            <span>الكورسات</span>
            <h2>الكورسات المتاحة</h2>
            <p>الكورسات المنشورة من المدرّسين على منصتنا</p>
          </div>

          <div className="course-search-controls" style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            margin: '20px 0'
          }}>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="ابحث عن كورس أو مدرس..."
              aria-label="البحث عن كورس"
              style={{
                flex: '1 1 240px',
                padding: '13px',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                fontFamily: 'inherit'
              }}
            />
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="تصفية حسب التخصص"
              style={{
                padding: '13px',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                fontFamily: 'inherit'
              }}
            >
              <option value="all">كل التخصصات</option>
              {availableCategories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          {coursesLoading && <p>⏳ جاري تحميل الكورسات...</p>}

          {coursesError && (
            <p style={{ color: 'red' }}>
              ❌ حدث خطأ أثناء تحميل الكورسات.
            </p>
          )}

          {!coursesLoading && !coursesError && courses.length === 0 && (
            <p>لا توجد كورسات منشورة حاليًا.</p>
          )}
{!coursesLoading && !coursesError && courses.length > 0 && filteredCourses.length === 0 && (
            <p style={{ textAlign: 'center', padding: '20px' }}>
              لا توجد نتائج مطابقة لبحثك.
            </p>
          )}
          <div className="courses-grid">
            {filteredCourses.map((course) => (
              <div className="course-card" key={course.id}>

                <div
                  className="course-image blue"
                  style={{
                    background: course.thumbnail
                      ? '#e2e8f0'
                      : getCourseBackground(course.category),
                    position: 'relative',
                    overflow: 'hidden',
                    minHeight: '190px'
                  }}
                >
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      loading="lazy"
                      style={{
                        width: '100%',
                        height: '190px',
                        objectFit: 'cover',
                        display: 'block'
                      }}
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: '65px' }}>
                      {getCourseIcon(course.category)}
                    </span>
                  )}

                  <small
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'rgba(15,23,42,0.8)',
                      color: '#fff',
                      padding: '7px 13px',
                      borderRadius: '20px'
                    }}
                  >
                    {course.category || 'عام'}
                  </small>
                </div>

                <div className="course-info">
                  <h3>{course.title}</h3>
                  <p>{course.description}</p>

                  <p className="instructor">
                    👨‍🏫 المدرّس: {course.instructor}
                  </p>

                  <div className="course-footer">
                    <strong>
                      {Number(course.price) === 0
                        ? 'مجاني'
                        : `${course.price} جنيه`}
                    </strong>

                    <button onClick={() => openCourse(course)}>
                      عرض الكورس ←
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>

        </div>
      </section>

      {/* My Courses */}
      {showMyCourses && currentUser?.role === 'student' && (
        <section
          id="my-courses"
          className="courses-section"
          style={{ padding: '60px 20px', background: '#f8fafc' }}
        >
          <div className="container">

            <div className="section-heading">
              <span>مساحتي التعليمية</span>
              <h2>كورساتي 📚</h2>
              <p>كل الكورسات التي اشتركت فيها</p>
            </div>

            <button
              type="button"
              className="secondary-btn"
              onClick={() => setShowMyCourses(false)}
              style={{ marginBottom: '25px', cursor: 'pointer' }}
            >
              إغلاق كورساتي
            </button>

            {myCoursesLoading && (
              <p>⏳ جاري تحميل كورساتك...</p>
            )}

            {!myCoursesLoading && myCourses.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px 20px',
                  background: '#fff',
                  borderRadius: '15px'
                }}
              >
                <div style={{ fontSize: '55px' }}>📚</div>
                <h3>لم تشترك في أي كورس حتى الآن</h3>
                <p>تصفح الكورسات المتاحة واشترك في الكورس المناسب لك.</p>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => {
                    setShowMyCourses(false)
                    document.getElementById('courses')?.scrollIntoView({
                      behavior: 'smooth'
                    })
                  }}
                >
                  استكشف الكورسات
                </button>
              </div>
            )}

            {!myCoursesLoading && myCourses.length > 0 && (
<div className="courses-grid">
                {myCourses.map((course) => (
                  <div className="course-card" key={course.id}>

                    <div
                      className="course-image blue"
                      style={{
                        background: course.thumbnail
                          ? '#e2e8f0'
                          : getCourseBackground(course.category),
                        position: 'relative',
                        overflow: 'hidden',
                        minHeight: '190px'
                      }}
                    >
                      {course.thumbnail ? (
                        <img
                          src={course.thumbnail}
                          alt={course.title}
                          loading="lazy"
                          style={{
                            width: '100%',
                            height: '190px',
                            objectFit: 'cover',
                            display: 'block'
                          }}
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                      ) : (
                        <span style={{ fontSize: '65px' }}>
                          {getCourseIcon(course.category)}
                        </span>
                      )}

                      <small
                        style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          background: '#059669',
                          color: '#fff',
                          padding: '7px 13px',
                          borderRadius: '20px'
                        }}
                      >
                        مشترك ✓
                      </small>
                    </div>

                    <div className="course-info">
                      <h3>{course.title}</h3>
                      <p>{course.description}</p>

                      <p className="instructor">
                        👨‍🏫 المدرّس: {course.instructor}
                      </p>

                      <div className="course-footer">
                        <strong style={{ color: '#059669' }}>
                          تم الاشتراك
                        </strong>

                        <button
                          type="button"
                          onClick={() => openCourse(course)}
                        >
                          ابدأ التعلم ←
                        </button>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}

          </div>
        </section>
      )}

      {/* Course Details */}
      {selectedCourse && (
        <section
          className="about-section"
          id="course-details"
          style={{ padding: '60px 20px' }}
        >
          <div className="container">

            <button
              onClick={closeCourse}
              className="secondary-btn"
              style={{ marginBottom: '25px', cursor: 'pointer' }}
            >
              ← الرجوع للكورسات
            </button>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '30px',
                alignItems: 'center',
                marginBottom: '35px'
              }}
            >
              <div>
                <div className="section-heading" style={{ textAlign: 'right' }}>
                  <span>تفاصيل الكورس</span>
                  <h2>{selectedCourse.title}</h2>
                  <p>{selectedCourse.description}</p>
                </div>

                <p>👨‍🏫 المدرّس: {selectedCourse.instructor}</p>
                <p>📚 التخصص: {selectedCourse.category || 'عام'}</p>
                <p>
                  💰 السعر: {Number(selectedCourse.price) === 0
                    ? 'مجاني'
                    : `${selectedCourse.price} جنيه`}
                </p>
                <p>📖 عدد الدروس: {lessons.length}</p>

                {/* Enrollment Button */}
                {currentUser?.role === 'student' && (
                  <div style={{ marginTop: '25px' }}>

                    {isEnrolled ? (
                      <div
                        style={{
                          background: '#dcfce7',
                          color: '#166534',
                          padding: '14px 18px',
                          borderRadius: '10px',
                          fontWeight: 'bold'
                        }}
                      >
                        ✅ أنت مشترك بالفعل في هذا الكورس
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={enrollInCourse}
                        disabled={enrollmentLoading}
                        style={{
                          width: '100%',
                          padding: '15px 25px',
                          border: 'none',
                          borderRadius: '10px',
                          background: enrollmentLoading ? '#94a3b8' : '#2563eb',
                          color: '#fff',
                          fontSize: '17px',
                          fontWeight: 'bold',
                          cursor: enrollmentLoading ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {enrollmentLoading
                          ? '⏳ جاري الاشتراك...'
                          : '🎓 اشترك في الكورس الآن'}
                      </button>
                    )}

                    {enrollmentMessage && (
                      <p
                        style={{
                          marginTop: '12px',
                          color: enrollmentMessage.includes('بنجاح') ||
                            enrollmentMessage.includes('مشترك')
                            ? '#15803d'
                            : '#dc2626',
                          fontWeight: 'bold'
                        }}
                      >
                        {enrollmentMessage}
                      </p>
                    )}

                  </div>
                )}

                {!currentUser && (
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    style={{
                      marginTop: '25px',
                      width: '100%',
                      padding: '15px',
                      border: 'none',
                      borderRadius: '10px',
                      background: '#2563eb',
                      color: '#fff',
                      fontSize: '16px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    سجل الدخول للاشتراك في الكورس
                  </button>
                )}

                {currentUser?.role === 'student' && (
              <StudentAssignments courseId={selectedCourse.id} />
            )}
            {currentUser?.role === 'instructor' && (
                  <p style={{ color: '#64748b', marginTop: '20px' }}>
                    أنت مسجل كمدرس، والاشتراك متاح لحسابات الطلاب.
                  </p>
                )}
              </div>

              <div
                style={{
                  borderRadius: '18px',
                  overflow: 'hidden',
                  minHeight: '230px',
                  background: getCourseBackground(selectedCourse.category),
                  boxShadow: '0 8px 25px rgba(0,0,0,0.12)'
                }}
              >
                {selectedCourse.thumbnail ? (
                  <img
                    src={selectedCourse.thumbnail}
                    alt={selectedCourse.title}
                    style={{
                      width: '100%',
                      height: '280px',
                      objectFit: 'cover',
                      display: 'block'
                    }}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <div
                    style={{
                      minHeight: '280px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '100px'
                    }}
                  >
                    {getCourseIcon(selectedCourse.category)}
                  </div>
                )}
              </div>
            </div>

            {/* Course Progress */}
            {currentUser?.role === 'student' && isEnrolled && (
              <div
                style={{
                  background: '#ffffff',
                  padding: '25px',
                  borderRadius: '15px',
                  marginBottom: '30px',
                  boxShadow: '0 5px 20px rgba(0,0,0,0.06)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                    marginBottom: '15px'
                  }}
                >
                  <h3 style={{ margin: 0 }}>📈 تقدمك في الكورس</h3>

                  <strong style={{ color: '#2563eb', fontSize: '22px' }}>
                    {progressLoading
                      ? '...'
                      : `${courseProgress?.progress_percentage ?? 0}%`}
                  </strong>
                </div>

                <div
                  style={{
                    width: '100%',
                    height: '13px',
                    background: '#e2e8f0',
                    borderRadius: '20px',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${courseProgress?.progress_percentage ?? 0}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #2563eb, #059669)',
                      borderRadius: '20px',
                      transition: 'width 0.4s ease'
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    marginTop: '15px',
                    color: '#475569'
                  }}
                >
                  <span>
                    ✅ مكتمل: {courseProgress?.completed_lessons ?? 0}
                  </span>

                  <span>
                    📚 إجمالي الدروس: {courseProgress?.total_lessons ?? lessons.length}
                  </span>

                  <span>
                    ⏳ متبقي: {courseProgress?.remaining_lessons ?? lessons.length}
                  </span>
                </div>

                {/* Certificate Section */}
                <div
                  style={{
                    marginTop: '25px',
                    padding: '22px',
                    borderRadius: '13px',
                    background: courseCompleted ? '#f0fdf4' : '#f8fafc',
                    border: courseCompleted
                      ? '1px solid #86efac'
                      : '1px solid #e2e8f0'
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>
                    🏆 شهادة إتمام الكورس
                  </h3>

                  {progressLoading || certificateLoading ? (
                    <p>⏳ جاري التحقق من الشهادة...</p>
                  ) : certificate ? (
                    <div>
                      <div
                        style={{
                          background: '#dcfce7',
                          color: '#166534',
                          padding: '15px',
                          borderRadius: '10px',
                          marginBottom: '15px',
                          fontWeight: 'bold'
                        }}
                      >
                        🎉 حصلت على شهادة إتمام هذا الكورس!
                      </div>

                      <div
                        style={{
                          background: '#ffffff',
                          border: '2px solid #d6b65c',
                          borderRadius: '12px',
                          padding: '22px',
                          textAlign: 'center',
                          marginBottom: '15px'
                        }}
                      >
                        <div style={{ fontSize: '38px' }}>🎓</div>
                        <h3 style={{ color: '#b38728' }}>
                          شهادة إتمام كورس
                        </h3>
                        <p style={{ color: '#64748b' }}>
                          تشهد منصة EduPlatform بأن الطالب
                        </p>
                        <h2 style={{ color: '#1e40af' }}>
                          {certificate.student || currentUser.username}
                        </h2>
                        <p>قد أتم بنجاح الكورس:</p>
                        <h3>{certificate.course || selectedCourse.title}</h3>
                        <small style={{ color: '#64748b' }}>
                          رقم الشهادة: {certificate.certificate_code}
                        </small>
                      </div>

                      <button
                        type="button"
                        onClick={printCertificate}
                        style={{
                          width: '100%',
                          padding: '14px',
                          border: 'none',
                          borderRadius: '10px',
                          background: '#2563eb',
                          color: '#ffffff',
                          fontSize: '16px',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        🖨️ طباعة الشهادة / حفظ PDF
                      </button>
                    </div>
                  ) : courseCompleted ? (
                    <div>
                      <p style={{ color: '#166534', fontWeight: 'bold' }}>
                        🎉 مبروك! لقد أكملت جميع دروس الكورس.
                      </p>

                      <p style={{ color: '#475569' }}>
                        يمكنك الآن إصدار شهادة إتمام الكورس الخاصة بك.
                      </p>

                      <button
                        type="button"
                        onClick={issueCertificate}
                        disabled={certificateLoading}
                        style={{
                          width: '100%',
                          padding: '15px',
                          border: 'none',
                          borderRadius: '10px',
                          background: certificateLoading ? '#94a3b8' : '#059669',
                          color: '#ffffff',
                          fontSize: '17px',
                          fontWeight: 'bold',
                          cursor: certificateLoading ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {certificateLoading
                          ? '⏳ جاري إصدار الشهادة...'
                          : '🏆 إصدار شهادتي الآن'}
                      </button>
                    </div>
                  ) : (
                    <p style={{ color: '#64748b', marginBottom: 0 }}>
                      أكمل جميع دروس الكورس حتى تتمكن من الحصول على شهادتك.
                    </p>
                  )}

                  {certificateMessage && (
                    <p
                      style={{
                        marginTop: '14px',
                        color: certificateMessage.includes('✅')
                          ? '#15803d'
                          : '#dc2626',
                        fontWeight: 'bold'
                      }}
                    >
                      {certificateMessage}
                    </p>
                  )}
                </div>
              </div>
            )}

            {currentUser?.role === 'student' && isEnrolled && (
              <div
                style={{
                  background: '#ffffff',
                  padding: '25px',
                  borderRadius: '15px',
                  marginBottom: '30px',
                  boxShadow: '0 5px 20px rgba(0,0,0,0.06)',
                  border: '1px solid #e2e8f0'
                }}
              >
                <h2 style={{ marginTop: 0 }}>📝 اختبار الكورس</h2>

                {quizLoading ? (
                  <p>⏳ جاري تحميل الاختبار...</p>
                ) : quizError && !quiz ? (
                  <p style={{ color: '#dc2626' }}>{quizError}</p>
                ) : quiz ? (
                  <>
                    <h3>{quiz.title}</h3>
                    <p style={{ color: '#64748b' }}>
                      درجة النجاح: {quiz.pass_percentage}%
                    </p>

                    {quiz.questions.map((question, index) => (
                      <div
                        key={question.id}
                        style={{
                          padding: '18px',
                          marginBottom: '18px',
                          borderRadius: '10px',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0'
                        }}
                      >
                        <h4>
                          {index + 1}. {question.text}
                        </h4>

                        {Object.entries(question.options).map(([key, value]) => (
                          <label
                            key={key}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '10px',
                              marginBottom: '7px',
                              cursor: quizResult ? 'default' : 'pointer',
                              borderRadius: '8px',
                              background: quizAnswers[question.id] === key
                                ? '#dbeafe'
                                : '#ffffff'
                            }}
                          >
                            <input
                              type="radio"
                              name={`question-${question.id}`}
                              value={key}
                              checked={quizAnswers[question.id] === key}
                              disabled={!!quizResult || quizSubmitting}
                              onChange={() => {
                                setQuizAnswers((previous) => ({
                                  ...previous,
                                  [question.id]: key
                                }))
                                setQuizError('')
                              }}
                            />
                            <span>{key}. {value}</span>
                          </label>
                        ))}
                      </div>
                    ))}

                    {!quizResult ? (
                      <button
                        type="button"
                        onClick={submitCourseQuiz}
                        disabled={quizSubmitting || quiz.questions.length === 0}
                        style={{
                          width: '100%',
                          padding: '15px',
                          border: 'none',
                          borderRadius: '10px',
                          background: quizSubmitting ? '#94a3b8' : '#2563eb',
                          color: '#ffffff',
                          fontSize: '17px',
                          fontWeight: 'bold',
                          cursor: quizSubmitting ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {quizSubmitting ? '⏳ جاري تصحيح الاختبار...' : '📤 تسليم الاختبار'}
                      </button>
                    ) : (
                      <div
                        style={{
                          padding: '20px',
                          borderRadius: '10px',
                          background: quizResult.passed ? '#dcfce7' : '#fee2e2',
                          color: quizResult.passed ? '#166534' : '#991b1b',
                          textAlign: 'center'
                        }}
                      >
                        <h2>
                          {quizResult.passed ? '🎉 مبروك! نجحت في الاختبار' : '❌ لم تحقق درجة النجاح'}
                        </h2>
                        <h3>
                          درجتك: {quizResult.score} من {quizResult.total_questions}
                        </h3>
                        <h3>النسبة: {quizResult.percentage}%</h3>
                        <p>درجة النجاح المطلوبة: {quizResult.pass_percentage}%</p>
                      </div>
                    )}

                    {quizError && (
                      <p style={{ color: '#dc2626', fontWeight: 'bold' }}>
                        {quizError}
                      </p>
                    )}

                    <div style={{
                      marginTop: '25px',
                      padding: '20px',
                      borderRadius: '10px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0'
                    }}>
                      <h3 style={{ marginTop: 0 }}>📋 سجل محاولات الاختبار</h3>

                      {quizAttemptsLoading ? (
                        <p>جاري تحميل سجل المحاولات...</p>
                      ) : quizAttemptsError ? (
                        <p style={{ color: '#dc2626' }}>{quizAttemptsError}</p>
                      ) : quizAttempts.length === 0 ? (
                        <p>لم تقم بأي محاولة حتى الآن.</p>
                      ) : (
                        <div style={{ overflowX: 'auto' }}>
                          <table style={{
                            width: '100%',
                            borderCollapse: 'collapse',
                            textAlign: 'center'
                          }}>
                            <thead>
                              <tr style={{ background: '#e2e8f0' }}>
                                <th style={{ padding: '12px' }}>الدرجة</th>
                                <th style={{ padding: '12px' }}>النسبة</th>
                                <th style={{ padding: '12px' }}>النتيجة</th>
                                <th style={{ padding: '12px' }}>التاريخ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {quizAttempts.map((attempt) => (
                                <tr key={attempt.id}>
                                  <td style={{ padding: '12px', borderBottom: '1px solid #e2e8f0' }}>
                                    {attempt.score} / {attempt.total_questions}
                                  </td>
                                  <td style={{ padding: '12px', borderBottom: '1px solid #e2e8f0' }}>
                                    {attempt.percentage}%
                                  </td>
                                  <td style={{
                                    padding: '12px',
                                    borderBottom: '1px solid #e2e8f0',
                                    color: attempt.passed ? '#15803d' : '#dc2626',
                                    fontWeight: 'bold'
                                  }}>
                                    {attempt.passed ? 'ناجح' : 'راسب'}
                                  </td>
                                  <td style={{ padding: '12px', borderBottom: '1px solid #e2e8f0' }}>
                                    {new Date(attempt.attempted_at).toLocaleString('ar-EG')}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p>لا يوجد اختبار متاح لهذا الكورس حاليًا.</p>
                )}
              </div>
            )}

            <div
              id="video-player"
              style={{
                background: '#ffffff',
                padding: '20px',
                borderRadius: '15px',
                marginBottom: '35px',
                boxShadow: '0 5px 20px rgba(0,0,0,0.06)'
              }}
            >
              <div className="section-heading">
                <span>مشاهدة الدرس</span>
                <h2>
                  {selectedLesson
                    ? selectedLesson.title
                    : 'اختر درسًا للبدء'}
                </h2>
                <p>
                  {selectedLesson?.description ||
                    'اختر أحد الدروس من القائمة لمشاهدة محتواه.'}
                </p>
              </div>

              {videoEmbedUrl ? (
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    paddingBottom: '56.25%',
                    height: 0,
                    overflow: 'hidden',
                    borderRadius: '12px',
                    background: '#111827'
                  }}
                >
                  <iframe
                    key={selectedLesson.id}
                    src={videoEmbedUrl}
                    title={selectedLesson.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      border: 0
                    }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    background: '#f1f5f9',
                    padding: '45px 20px',
                    borderRadius: '12px',
                    textAlign: 'center',
                    color: '#475569'
                  }}
                >
                  🎬 لا يوجد فيديو لهذا الدرس حاليًا.
                </div>
              )}

              {/* Complete Lesson Button */}
              {currentUser?.role === 'student' && isEnrolled && selectedLesson && (
                <div
                  style={{
                    marginTop: '20px',
                    padding: '18px',
                    background: '#f8fafc',
                    borderRadius: '12px'
                  }}
                >
                  {selectedLessonCompleted ? (
                    <div
                      style={{
                        background: '#dcfce7',
                        color: '#166534',
                        padding: '14px',
                        borderRadius: '10px',
                        textAlign: 'center',
                        fontWeight: 'bold'
                      }}
                    >
                      ✅ لقد أكملت هذا الدرس
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={completeSelectedLesson}
                      disabled={completingLesson}
                      style={{
                        width: '100%',
                        padding: '15px',
                        border: 'none',
                        borderRadius: '10px',
                        background: completingLesson ? '#94a3b8' : '#059669',
                        color: '#ffffff',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        cursor: completingLesson ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {completingLesson
                        ? '⏳ جاري تسجيل التقدم...'
                        : '✓ تم إكمال الدرس'}
                    </button>
                  )}

                  {progressMessage && (
                    <p
                      style={{
                        marginTop: '12px',
                        textAlign: 'center',
                        color: progressMessage.includes('✅')
                          ? '#15803d'
                          : '#dc2626',
                        fontWeight: 'bold'
                      }}
                    >
                      {progressMessage}
                    </p>
                  )}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '15px',
                  marginTop: '20px',
                  flexWrap: 'wrap'
                }}
              >
                <button
                  onClick={goToPreviousLesson}
                  disabled={!selectedLesson || currentLessonIndex <= 0}
                  style={navigationButtonStyle(
                    !selectedLesson || currentLessonIndex <= 0
                  )}
                >
                  → الدرس السابق
                </button>

                <button
                  onClick={goToNextLesson}
                  disabled={
                    !selectedLesson ||
                    currentLessonIndex === -1 ||
                    currentLessonIndex >= lessons.length - 1
                  }
                  style={navigationButtonStyle(
                    !selectedLesson ||
                    currentLessonIndex === -1 ||
                    currentLessonIndex >= lessons.length - 1
                  )}
                >
                  الدرس التالي ←
                </button>
              </div>
            </div>

            <div className="section-heading">
              <span>محتوى الكورس</span>
              <h2>الدروس التعليمية</h2>
              <p>اضغط على أي درس لعرض الفيديو الخاص به</p>
            </div>

            {lessonsLoading && <p>⏳ جاري تحميل الدروس...</p>}

            {lessonsError && (
              <p style={{ color: 'red' }}>
                ❌ حدث خطأ أثناء تحميل الدروس.
              </p>
            )}

            {!lessonsLoading && !lessonsError && lessons.length === 0 && (
              <p>لا توجد دروس في هذا الكورس حاليًا.</p>
            )}

            <div style={{ display: 'grid', gap: '15px' }}>
              {lessons.map((lesson) => {
                const isLessonCompleted = completedLessonIds.includes(lesson.id)

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => selectLesson(lesson)}
                    style={{
                      background: selectedLesson?.id === lesson.id
                        ? '#eaf1ff'
                        : '#ffffff',
                      border: selectedLesson?.id === lesson.id
                        ? '2px solid #2563eb'
                        : '2px solid transparent',
                      padding: '20px',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '15px',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.05)',
                      cursor: 'pointer',
                      textAlign: 'right',
                      width: '100%',
                      color: '#172033'
                    }}
                  >
                    <div
                      style={{
                        background: isLessonCompleted ? '#dcfce7' : '#e8f0ff',
                        width: '45px',
                        height: '45px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'bold',
                        color: isLessonCompleted ? '#15803d' : '#2563eb',
                        flexShrink: 0
                      }}
                    >
                      {isLessonCompleted ? '✓' : lesson.order}
                    </div>

                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 8px' }}>
                        {lesson.title}
                      </h3>
                      <p style={{ margin: 0, color: '#666' }}>
                        {lesson.description}
                      </p>
                    </div>

                    <span style={{ fontSize: '22px' }}>
                      {isLessonCompleted ? '✅' : lesson.video_url ? '▶️' : '🔒'}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Course Reviews */}
            <div
              id="course-reviews"
              style={{
                marginTop: '45px',
                padding: '28px',
                background: '#ffffff',
                borderRadius: '16px',
                boxShadow: '0 5px 20px rgba(0,0,0,0.06)'
              }}
            >
              <div className="section-heading">
                <span>آراء الطلاب</span>
                <h2>تقييمات الكورس ⭐</h2>
                <p>شارك تجربتك التعليمية واطلع على آراء الطلاب الآخرين</p>
              </div>

              {/* Rating Summary */}
              <div
                style={{
                  background: '#f8fafc',
                  borderRadius: '13px',
                  padding: '22px',
                  marginBottom: '25px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '20px',
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <strong style={{ fontSize: '42px', color: '#0f172a' }}>
                    {averageRating.toFixed(1)}
                  </strong>

                  <div style={{ color: '#f59e0b', fontSize: '23px' }}>
                    {'★'.repeat(Math.round(averageRating))}
                    {'☆'.repeat(5 - Math.round(averageRating))}
                  </div>

                  <p style={{ margin: '5px 0 0', color: '#64748b' }}>
                    متوسط التقييم
                  </p>
                </div>

                <div
                  style={{
                    width: '1px',
                    height: '65px',
                    background: '#cbd5e1'
                  }}
                />

                <div style={{ textAlign: 'center' }}>
                  <strong style={{ fontSize: '35px', color: '#2563eb' }}>
                    {totalReviews}
                  </strong>
                  <p style={{ margin: '5px 0 0', color: '#64748b' }}>
                    عدد التقييمات
                  </p>
                </div>
              </div>

              {/* Add Review Form */}
              {currentUser?.role === 'student' && isEnrolled && (
                <div
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '13px',
                    padding: '22px',
                    marginBottom: '30px'
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>
                    ✍️ أضف تقييمك للكورس
                  </h3>

                  {hasReviewed ? (
                    <div
                      style={{
                        background: '#dcfce7',
                        color: '#166534',
                        padding: '15px',
                        borderRadius: '10px',
                        fontWeight: 'bold'
                      }}
                    >
                      ✅ لقد أرسلت تقييمك لهذا الكورس بالفعل. شكرًا لمشاركتك!
                    </div>
                  ) : (
                    <>
                      <p style={{ marginBottom: '10px' }}>
                        اختر عدد النجوم:
                      </p>

                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          direction: 'ltr',
                          justifyContent: 'flex-end',
                          marginBottom: '20px'
                        }}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setSelectedRating(star)}
                            aria-label={`تقييم ${star} من 5`}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: star <= selectedRating ? '#f59e0b' : '#cbd5e1',
                              fontSize: '35px',
                              cursor: 'pointer',
                              padding: '2px'
                            }}
                          >
                            ★
                          </button>
                        ))}
                      </div>

                      <label
                        htmlFor="review-comment"
                        style={{
                          display: 'block',
                          fontWeight: 'bold',
                          marginBottom: '9px'
                        }}
                      >
                        تعليقك على الكورس:
                      </label>

                      <textarea
                        id="review-comment"
                        value={reviewComment}
                        onChange={(event) => setReviewComment(event.target.value)}
                        placeholder="اكتب رأيك في محتوى الكورس والمدرس وتجربتك التعليمية..."
                        rows={4}
                        style={{
                          width: '100%',
                          boxSizing: 'border-box',
                          padding: '14px',
                          border: '1px solid #cbd5e1',
                          borderRadius: '10px',
                          fontFamily: 'inherit',
                          fontSize: '15px',
                          resize: 'vertical',
                          marginBottom: '15px'
                        }}
                      />

                      <button
                        type="button"
                        onClick={submitReview}
                        disabled={reviewSubmitting}
                        style={{
                          width: '100%',
                          padding: '14px',
                          border: 'none',
                          borderRadius: '10px',
                          background: reviewSubmitting ? '#94a3b8' : '#2563eb',
                          color: '#ffffff',
                          fontSize: '16px',
                          fontWeight: 'bold',
                          cursor: reviewSubmitting ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {reviewSubmitting
                          ? '⏳ جاري إرسال التقييم...'
                          : 'إرسال التقييم'}
                      </button>
                    </>
                  )}

                  {reviewMessage && (
                    <p
                      style={{
                        marginTop: '14px',
                        color: reviewMessage.includes('✅') ? '#15803d' : '#dc2626',
                        fontWeight: 'bold'
                      }}
                    >
                      {reviewMessage}
                    </p>
                  )}
                </div>
              )}

              {currentUser?.role === 'student' && !isEnrolled && (
                <div
                  style={{
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    padding: '15px',
                    borderRadius: '10px',
                    marginBottom: '25px'
                  }}
                >
                  🎓 اشترك في الكورس أولًا حتى تتمكن من تقييمه.
                </div>
              )}

              {!currentUser && (
                <div
                  style={{
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    padding: '15px',
                    borderRadius: '10px',
                    marginBottom: '25px'
                  }}
                >
                  سجل الدخول واشترك في الكورس حتى تتمكن من تقييمه.
                </div>
              )}

              {currentUser?.role === 'student' && (
              <StudentAssignments courseId={selectedCourse.id} />
            )}
            {currentUser?.role === 'instructor' && (
                <div
                  style={{
                    background: '#f1f5f9',
                    color: '#475569',
                    padding: '15px',
                    borderRadius: '10px',
                    marginBottom: '25px'
                  }}
                >
                  التقييمات متاحة للطلاب المسجلين في الكورس.
                </div>
              )}

              {/* Reviews List */}
              <h3 style={{ marginBottom: '18px' }}>
                💬 آراء الطلاب ({totalReviews})
              </h3>

              {reviewsLoading && (
                <p>⏳ جاري تحميل التقييمات...</p>
              )}

              {!reviewsLoading && reviews.length === 0 && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '30px 15px',
                    background: '#f8fafc',
                    borderRadius: '12px',
                    color: '#64748b'
                  }}
                >
                  <div style={{ fontSize: '40px' }}>💬</div>
                  <p>لا توجد تقييمات لهذا الكورس حتى الآن.</p>
                  <p>كن أول من يشارك رأيه!</p>
                </div>
              )}

              {!reviewsLoading && reviews.length > 0 && (
                <div style={{ display: 'grid', gap: '15px' }}>
                  {reviews.map((review) => (
                    <div
                      key={review.id}
                      style={{
                        padding: '20px',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        background: '#ffffff'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                          marginBottom: '12px'
                        }}
                      >
                        <strong style={{ color: '#0f172a' }}>
                          👤 {review.student}
                        </strong>

                        <span
                          style={{
                            color: '#f59e0b',
                            fontSize: '21px',
                            direction: 'ltr'
                          }}
                        >
                          {'★'.repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)))}
                          {'☆'.repeat(5 - Math.max(0, Math.min(5, Number(review.rating) || 0)))}
                        </span>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          color: '#475569',
                          lineHeight: '1.8',
                          whiteSpace: 'pre-wrap'
                        }}
                      >
                        {review.comment || 'لم يكتب الطالب تعليقًا.'}
                      </p>

                      {review.created_at && (
                        <small
                          style={{
                            display: 'block',
                            marginTop: '12px',
                            color: '#94a3b8'
                          }}
                        >
                          {new Date(review.created_at).toLocaleDateString('ar-EG')}
                        </small>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {currentUser?.role === 'student' && (
              <StudentAssignments courseId={selectedCourse.id} />
            )}
            {currentUser?.role === 'instructor' && (
              <>
                <button
                  onClick={() => setShowInstructorDashboard(!showInstructorDashboard)}
                  style={{
                    marginTop: '35px',
                    padding: '14px 25px',
                    border: 'none',
                    borderRadius: '10px',
                    background: '#0f172a',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  {showInstructorDashboard
                    ? 'إغلاق لوحة تحكم المدرس'
                    : '👨‍🏫 فتح لوحة تحكم المدرس'}
                </button>

                {showInstructorDashboard && (
                  <>
                    <InstructorAssignments courseId={selectedCourse.id} />
                    <InstructorDashboard
                      courseId={selectedCourse.id}
                      onLessonAdded={refreshLessons}
                    />
                  </>
                )}
              </>
            )}

          </div>
        </section>
      )}

      {/* About */}
      <section className="about-section" id="about">
        <div className="container about-content">

          <div>
            <span className="about-label">لماذا منصتنا؟</span>
            <h2>تعلم بالطريقة التي تناسبك</h2>

            <p>
              نوفر لك تجربة تعليمية سهلة ومنظمة تساعدك على
              الوصول إلى أهدافك، ومتابعة تقدمك في الكورسات
              من أي مكان وفي أي وقت.
            </p>

            <div className="about-features">
              <div><span>✅</span><strong>محتوى تعليمي متنوع</strong></div>
              <div><span>✅</span><strong>تعلم في أي وقت</strong></div>
              <div><span>✅</span><strong>مدرسون متخصصون</strong></div>
              <div><span>✅</span><strong>تابع تقدمك باستمرار</strong></div>
            </div>

            <a href="#courses" className="primary-btn">
              ابدأ التعلم الآن ←
            </a>
          </div>

          <div className="about-visual">
            <div className="about-icon">📚</div>
            <h3>استثمر في نفسك</h3>
            <p>المعرفة هي طريقك نحو مستقبل أفضل</p>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">

          <div className="footer-content">
            <div>
              <a href="#home" className="brand">
                <span className="brand-icon">E</span>
                Edu<span>Platform</span>
              </a>

              <p>
                منصتك التعليمية لتطوير مهاراتك وبناء مستقبلك.
              </p>
            </div>

            <div className="footer-links">
              <a href="#home">الرئيسية</a>
              <a href="#courses">الكورسات</a>
              <a href="#categories">التخصصات</a>
              <a href="#about">من نحن</a>
            </div>
          </div>

          <div className="footer-bottom">
            جميع الحقوق محفوظة © EduPlatform 2026
          </div>

        </div>
      </footer>

      {profileOpen && (
        <div
          className="profile-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.65)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setProfileOpen(false)
          }}
        >
          <form
            onSubmit={saveProfile}
            style={{
              background: '#fff',
              width: '100%',
              maxWidth: '480px',
              padding: '28px',
              borderRadius: '18px',
              display: 'grid',
              gap: '14px',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <h2>الملف الشخصي</h2>

            <label>رقم الهاتف</label>
            <input
              value={profileData.phone}
              onChange={(event) => setProfileData({
                ...profileData,
                phone: event.target.value
              })}
              maxLength={20}
            />

            <label>نبذة عنك</label>
            <textarea
              value={profileData.bio}
              onChange={(event) => setProfileData({
                ...profileData,
                bio: event.target.value
              })}
              rows={4}
            />

            <label>رابط الصورة الشخصية</label>
            <input
              type="url"
              value={profileData.profile_image}
              onChange={(event) => setProfileData({
                ...profileData,
                profile_image: event.target.value
              })}
              placeholder="https://example.com/photo.jpg"
            />

            {profileMessage && <p role="status">{profileMessage}</p>}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" disabled={profileSaving}>
                {profileSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </button>

              <button type="button" onClick={() => setProfileOpen(false)}>
                إغلاق
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  )
}

function navigationButtonStyle(disabled) {
  return {
    padding: '12px 25px',
    border: 'none',
    borderRadius: '10px',
    background: disabled ? '#cbd5e1' : '#2563eb',
    color: '#ffffff',
    cursor: disabled ? 'not-allowed' : 'pointer'
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }

    return entities[character]
  })
}

export default App
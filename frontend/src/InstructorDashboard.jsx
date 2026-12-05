import { useEffect, useState } from 'react'

function InstructorDashboard({ courseId, onLessonAdded }) {
  const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api')

  const [courses, setCourses] = useState([])
  const [lessons, setLessons] = useState([])
  // إدارة الاختبارات
  const [quizTitle, setQuizTitle] = useState('')
  const [passPercentage, setPassPercentage] = useState('50')
  const [quizId, setQuizId] = useState(null)
  const [quizSaving, setQuizSaving] = useState(false)
  const [quizMessage, setQuizMessage] = useState('')
  const [quizError, setQuizError] = useState(false)

  const [questionText, setQuestionText] = useState('')
  const [optionA, setOptionA] = useState('')
  const [optionB, setOptionB] = useState('')
  const [optionC, setOptionC] = useState('')
  const [optionD, setOptionD] = useState('')
  const [correctAnswer, setCorrectAnswer] = useState('A')
  const [questionSaving, setQuestionSaving] = useState(false)
  // نتائج اختبارات الطلاب
  const [quizResults, setQuizResults] = useState(null)
  const [resultsLoading, setResultsLoading] = useState(false)
  const [resultsError, setResultsError] = useState('')
  const [instructorQuestions, setInstructorQuestions] = useState([])
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [editingQuestionId, setEditingQuestionId] = useState(null)
  const [editQuestion, setEditQuestion] = useState({
    text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_answer: 'A'
  })
  const [questionActionLoading, setQuestionActionLoading] = useState(false)
  const [courseStudents, setCourseStudents] = useState([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [studentsError, setStudentsError] = useState('')
  const [studentsLoaded, setStudentsLoaded] = useState(false)
const [courseReviews, setCourseReviews] = useState([])
const [reviewsSummary, setReviewsSummary] = useState(null)
const [reviewsLoading, setReviewsLoading] = useState(false)
const [reviewsError, setReviewsError] = useState('')
const [courseStatistics, setCourseStatistics] = useState(null)
const [statisticsLoading, setStatisticsLoading] = useState(false)
const [statisticsError, setStatisticsError] = useState('')

  // بيانات الكورس
  const [courseTitle, setCourseTitle] = useState('')
  const [courseDescription, setCourseDescription] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState('0')
  const [thumbnail, setThumbnail] = useState('')
  const [editingCourseId, setEditingCourseId] = useState(null)
  const [courseLoading, setCourseLoading] = useState(false)
  const [courseMessage, setCourseMessage] = useState('')
  const [courseError, setCourseError] = useState(false)

  // بيانات الدرس
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [editingId, setEditingId] = useState(null)

  // تحميل الكورسات
  const loadCourses = async () => {
    try {
      const response = await fetch(`${API}/courses/`, {
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error('تعذر تحميل الكورسات')
      }

      setCourses(data.courses || [])
    } catch (err) {
      setCourseError(true)
      setCourseMessage(err.message)
    }
  }

  // تحميل الدروس
  const loadLessons = async () => {
    if (!courseId) {
      setLessons([])
      return
    }

    try {
      const response = await fetch(
        `${API}/courses/${courseId}/lessons/`,
        {
          credentials: 'include',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error('تعذر تحميل الدروس')
      }

      setLessons(data.lessons || [])
    } catch (err) {
      setError(true)
      setMessage(err.message)
    }
  }

  useEffect(() => {
    loadCourses()
  }, [])

  useEffect(() => {
    loadLessons()
  }, [courseId])

  const loadQuizResults = async () => {
    if (!courseId || resultsLoading) return

    setResultsLoading(true)
    setResultsError('')

    try {
      const response = await fetch(`${API}/courses/${courseId}/quiz/results/`, {
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذر تحميل نتائج الطلاب')
      }

      setQuizResults(data)
    } catch (err) {
      setResultsError(err.message)
    } finally {
      setResultsLoading(false)
    }
  }

  const loadCourseStudents = async () => {
    if (!courseId || studentsLoading) return

    setStudentsLoading(true)
    setStudentsError('')

    try {
      const response = await fetch(`${API}/courses/${courseId}/students/`, {
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'تعذر تحميل الطلاب المسجلين')
      }

      setCourseStudents(data.students || [])
      setStudentsLoaded(true)
    } catch (err) {
      setStudentsError(err.message)
    } finally {
      setStudentsLoading(false)
    }
  }
  const loadCourseProgress = async () => {
    if (!courseId || studentsLoading) return

    setStudentsLoading(true)
    setStudentsError('')

    try {
      const response = await fetch(`${API}/courses/${courseId}/progress/instructor/`, {
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'تعذر تحميل تقدم الطلاب')
      }

      setCourseStudents((currentStudents) =>
        currentStudents.map((student) => {
          const progress = data.students.find((item) => item.id === student.id)
          return progress ? { ...student, ...progress } : student
        })
      )
    } catch (err) {
      setStudentsError(err.message)
    } finally {
      setStudentsLoading(false)
    }
  }
  
const loadCourseStatistics = async () => {
    if (!courseId) return

    setStatisticsLoading(true)
    setStatisticsError('')

    try {
        const response = await fetch(
            `${API}/courses/${courseId}/statistics/instructor/`,
            { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
            throw new Error(data.error || 'تعذر تحميل الإحصائيات')
        }

        setCourseStatistics(data)
    } catch (error) {
        setStatisticsError(error.message)
    } finally {
        setStatisticsLoading(false)
    }
}

const loadCourseReviews = async () => {
    if (!courseId) return

    setReviewsLoading(true)
    setReviewsError('')

    try {
        const response = await fetch(
            `${API}/courses/${courseId}/reviews/instructor/`,
            { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
            throw new Error(data.error || 'تعذر تحميل التقييمات')
        }

        setCourseReviews(data.reviews || [])
        setReviewsSummary(data)
    } catch (error) {
        setReviewsError(error.message)
    } finally {
        setReviewsLoading(false)
    }
}
const handleQuizSubmit = async (event) => {
    event.preventDefault()
    if (quizSaving) return

    setQuizSaving(true)
    setQuizMessage('')
    setQuizError(false)

    try {
      const response = await fetch(`${API}/courses/${courseId}/quiz/manage/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: quizTitle.trim(),
          pass_percentage: passPercentage
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذر حفظ الاختبار')
      }

      setQuizId(data.quiz.id)
      setQuizMessage('✅ تم حفظ الاختبار بنجاح. يمكنك الآن إضافة الأسئلة.')
    } catch (err) {
      setQuizError(true)
      setQuizMessage(`❌ ${err.message}`)
    } finally {
      setQuizSaving(false)
    }
  }

  const loadInstructorQuizQuestions = async () => {
    if (!courseId) return

    setQuestionsLoading(true)

    try {
      const response = await fetch(`${API}/courses/${courseId}/quiz/questions/`, {
        credentials: 'include'
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذر تحميل الأسئلة')
      }

      setInstructorQuestions(data.questions || [])

      if (data.quiz) {
        setQuizId(data.quiz.id)
        setQuizTitle(data.quiz.title || '')
        setPassPercentage(String(data.quiz.pass_percentage ?? 50))
      } else {
        setQuizId(null)
        setQuizTitle('')
        setPassPercentage('50')
        setInstructorQuestions([])
      }
    } catch (err) {
      setQuizError(true)
      setQuizMessage(`❌ ${err.message}`)
    } finally {
      setQuestionsLoading(false)
    }
  }

  useEffect(() => {
    setInstructorQuestions([])
    setQuizId(null)
    setEditingQuestionId(null)

    if (courseId) {
      loadInstructorQuizQuestions()
    }
  }, [courseId])

  const handleEditQuestion = (question) => {
    setEditingQuestionId(question.id)
    setEditQuestion({
      text: question.text,
      option_a: question.option_a,
      option_b: question.option_b,
      option_c: question.option_c,
      option_d: question.option_d,
      correct_answer: question.correct_answer
    })
  }

  const handleUpdateQuestion = async (event) => {
    event.preventDefault()

    if (!editingQuestionId || questionActionLoading) return

    setQuestionActionLoading(true)

    try {
      const response = await fetch(
        `${API}/courses/${courseId}/quiz/questions/${editingQuestionId}/update/`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(editQuestion)
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذر تعديل السؤال')
      }

      setEditingQuestionId(null)
      setQuizError(false)
      setQuizMessage('✅ تم تعديل السؤال بنجاح.')
      await loadInstructorQuizQuestions()
    } catch (err) {
      setQuizError(true)
      setQuizMessage(`❌ ${err.message}`)
    } finally {
      setQuestionActionLoading(false)
    }
  }

  const handleDeleteQuestion = async (questionId) => {
    const confirmed = window.confirm('هل أنت متأكد من حذف هذا السؤال؟')
    if (!confirmed || questionActionLoading) return

    setQuestionActionLoading(true)

    try {
      const response = await fetch(
        `${API}/courses/${courseId}/quiz/questions/${questionId}/delete/`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذر حذف السؤال')
      }

      if (editingQuestionId === questionId) {
        setEditingQuestionId(null)
      }

      setQuizError(false)
      setQuizMessage('✅ تم حذف السؤال بنجاح.')
      await loadInstructorQuizQuestions()
    } catch (err) {
      setQuizError(true)
      setQuizMessage(`❌ ${err.message}`)
    } finally {
      setQuestionActionLoading(false)
    }
  }
  const handleQuestionSubmit = async (event) => {
    event.preventDefault()
    if (!quizId || questionSaving) return

    setQuestionSaving(true)
    setQuizMessage('')
    setQuizError(false)

    try {
      const response = await fetch(`${API}/courses/${courseId}/quiz/questions/add/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          text: questionText.trim(),
          option_a: optionA.trim(),
          option_b: optionB.trim(),
          option_c: optionC.trim(),
          option_d: optionD.trim(),
          correct_answer: correctAnswer
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'تعذرت إضافة السؤال')
      }

      setQuestionText('')
      setOptionA('')
      setOptionB('')
      setOptionC('')
      setOptionD('')
      setCorrectAnswer('A')
      setQuizMessage('✅ تمت إضافة السؤال بنجاح.')
      await loadInstructorQuizQuestions()
    } catch (err) {
      setQuizError(true)
      setQuizMessage(`❌ ${err.message}`)
    } finally {
      setQuestionSaving(false)
    }
  }

  const courseInputStyle = {
    width: '100%',
    padding: '12px',
    marginTop: '8px',
    marginBottom: '16px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '15px',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  }

  const resetCourseForm = () => {
    setCourseTitle('')
    setCourseDescription('')
    setCategory('')
    setPrice('0')
    setThumbnail('')
    setEditingCourseId(null)
  }

  const resetLessonForm = () => {
    setTitle('')
    setDescription('')
    setVideoUrl('')
    setEditingId(null)
  }

  // إنشاء أو تعديل كورس
  const handleCourseSubmit = async (event) => {
    event.preventDefault()

    if (courseLoading) return

    setCourseLoading(true)
    setCourseMessage('')
    setCourseError(false)

    try {
      const isEditing = editingCourseId !== null

      const url = isEditing
        ? `${API}/courses/${editingCourseId}/update/`
        : `${API}/courses/add/`

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: courseTitle.trim(),
          description: courseDescription.trim(),
          category: category.trim(),
          price,
          thumbnail: thumbnail.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'حدث خطأ أثناء حفظ الكورس')
      }

      setCourseMessage(
        isEditing
          ? '✅ تم تعديل الكورس بنجاح!'
          : '✅ تم إنشاء الكورس بنجاح!'
      )

      resetCourseForm()

      await loadCourses()

      setTimeout(() => {
        window.location.reload()
      }, 1200)

    } catch (err) {
      setCourseError(true)
      setCourseMessage(`❌ ${err.message}`)
    } finally {
      setCourseLoading(false)
    }
  }

  // تجهيز الكورس للتعديل
  const handleEditCourse = (course) => {
    setEditingCourseId(course.id)
    setCourseTitle(course.title)
    setCourseDescription(course.description)
    setCategory(course.category || '')
    setPrice(String(course.price))
    setThumbnail(course.thumbnail || '')
    setCourseMessage('')

    document.getElementById('course-form')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  // حذف كورس
  const handleDeleteCourse = async (id) => {
    const confirmed = window.confirm(
      'هل أنت متأكد من حذف هذا الكورس؟ قد يؤدي الحذف إلى حذف الدروس والبيانات المرتبطة به.'
    )

    if (!confirmed) return

    setCourseMessage('')
    setCourseError(false)

    try {
      const response = await fetch(
        `${API}/courses/${id}/delete/`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'تعذر حذف الكورس')
      }

      setCourseMessage('🗑️ تم حذف الكورس بنجاح!')

      setTimeout(() => {
        window.location.reload()
      }, 1200)

    } catch (err) {
      setCourseError(true)
      setCourseMessage(`❌ ${err.message}`)
    }
  }

  // إضافة أو تعديل درس
  const handleLessonSubmit = async (event) => {
    event.preventDefault()

    if (loading) return

    setLoading(true)
    setMessage('')
    setError(false)

    try {
      const isEditing = editingId !== null

      const url = isEditing
        ? `${API}/lessons/${editingId}/update/`
        : `${API}/courses/${courseId}/lessons/add/`

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          video_url: videoUrl.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'حدث خطأ')
      }

      setMessage(
        isEditing
          ? '✅ تم تعديل الدرس بنجاح!'
          : '✅ تم إضافة الدرس بنجاح!'
      )

      resetLessonForm()
      await loadLessons()

      if (onLessonAdded) {
        await onLessonAdded()
      }

    } catch (err) {
      setError(true)
      setMessage(`❌ ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  // تعديل درس
  const handleEditLesson = (lesson) => {
    setEditingId(lesson.id)
    setTitle(lesson.title)
    setDescription(lesson.description)
    setVideoUrl(lesson.video_url)
    setMessage('')

    document.getElementById('lesson-form')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  // حذف درس
  const handleDeleteLesson = async (lessonId) => {
    const confirmed = window.confirm(
      'هل أنت متأكد أنك تريد حذف هذا الدرس؟'
    )

    if (!confirmed) return

    setMessage('')
    setError(false)

    try {
      const response = await fetch(
        `${API}/lessons/${lessonId}/delete/`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'تعذر حذف الدرس')
      }

      setMessage('🗑️ تم حذف الدرس بنجاح!')

      if (editingId === lessonId) {
        resetLessonForm()
      }

      await loadLessons()

      if (onLessonAdded) {
        await onLessonAdded()
      }

    } catch (err) {
      setError(true)
      setMessage(`❌ ${err.message}`)
    }
  }

  return (
    <div
      style={{
        background: '#ffffff',
        padding: '25px',
        borderRadius: '16px',
        marginTop: '25px',
        boxShadow: '0 5px 25px rgba(0,0,0,0.08)',
        color: '#172033',
      }}
    >
      <h2>👨‍🏫 لوحة تحكم المدرس</h2>

      <p style={{ color: '#64748b' }}>
        إدارة الكورسات والدروس الخاصة بك.
      </p>

      <hr />

      {/* إدارة الكورسات */}
      <h3>📚 الكورسات المنشورة ({courses.length})</h3>

      {courses.length === 0 ? (
        <p>لا توجد كورسات منشورة حاليًا.</p>
      ) : (
        courses.map((course) => (
          <div
            key={course.id}
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '15px',
              marginBottom: '12px',
              background: '#f8fafc',
            }}
          >
            <h4>{course.title}</h4>

            <p style={{ color: '#64748b' }}>
              {course.description}
            </p>

            <p>
              التصنيف: {course.category || 'غير محدد'}
            </p>

            <p>
              السعر: {Number(course.price) === 0 ? 'مجاني' : course.price}
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleEditCourse(course)}
                style={{
                  padding: '9px 16px',
                  border: 0,
                  borderRadius: '8px',
                  background: '#2563eb',
                  color: 'white',
                  cursor: 'pointer',
                }}
              >
                ✏️ تعديل الكورس
              </button>

              <button
                type="button"
                onClick={() => handleDeleteCourse(course.id)}
                style={{
                  padding: '9px 16px',
                  border: 0,
                  borderRadius: '8px',
                  background: '#dc2626',
                  color: 'white',
                  cursor: 'pointer',
                }}
              >
                🗑️ حذف الكورس
              </button>
            </div>
          </div>
        ))
      )}

      <hr />

      {/* إنشاء وتعديل كورس */}
      <div id="course-form">
        <h3>
          {editingCourseId
            ? '✏️ تعديل بيانات الكورس'
            : '➕ إنشاء كورس جديد'}
        </h3>

        <form onSubmit={handleCourseSubmit}>
          <label>اسم الكورس</label>

          <input
            style={courseInputStyle}
            value={courseTitle}
            onChange={(e) => setCourseTitle(e.target.value)}
            placeholder="مثال: Web Development"
            required
          />

          <label>وصف الكورس</label>

          <textarea
            style={{
              ...courseInputStyle,
              minHeight: '90px',
            }}
            value={courseDescription}
            onChange={(e) => setCourseDescription(e.target.value)}
            placeholder="اكتب وصف الكورس"
            required
          />

          <label>التصنيف</label>

          <input
            style={courseInputStyle}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="مثال: Programming"
          />

          <label>سعر الكورس</label>

          <input
            style={courseInputStyle}
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />

          <label>رابط صورة الكورس</label>

          <input
            style={courseInputStyle}
            type="url"
            value={thumbnail}
            onChange={(e) => setThumbnail(e.target.value)}
            placeholder="https://example.com/image.jpg"
          />

          <button
            type="submit"
            disabled={courseLoading}
            style={{
              width: '100%',
              padding: '13px',
              border: 0,
              borderRadius: '9px',
              background: '#2563eb',
              color: 'white',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            {courseLoading
              ? 'جاري الحفظ...'
              : editingCourseId
                ? '💾 حفظ تعديلات الكورس'
                : '🚀 إنشاء الكورس'}
          </button>

          {editingCourseId && (
            <button
              type="button"
              onClick={resetCourseForm}
              style={{
                width: '100%',
                padding: '12px',
                marginTop: '10px',
                border: '1px solid #cbd5e1',
                borderRadius: '9px',
                background: '#f1f5f9',
                cursor: 'pointer',
              }}
            >
              إلغاء التعديل
            </button>
          )}

          {courseMessage && (
            <p
              style={{
                color: courseError ? '#dc2626' : '#15803d',
                fontWeight: 'bold',
              }}
            >
              {courseMessage}
            </p>
          )}
        </form>
      </div>

      <hr />

      {/* إدارة الاختبارات */}
      <hr />

      <hr />

      <h3>👨‍🎓 الطلاب المسجلون في الكورس</h3>

      <button
        type="button"
        onClick={loadCourseStudents}
        disabled={!courseId || studentsLoading}
        style={{
          padding: '12px 20px',
          border: 0,
          borderRadius: '8px',
          background: '#2563eb',
          color: '#fff',
          cursor: 'pointer',
          marginBottom: '12px'
        }}
      >
        {studentsLoading ? 'جاري تحميل الطلاب...' : 'عرض الطلاب المسجلين / تحديث'}
      </button>

      {studentsError && (
        <p style={{ color: 'red' }}>{studentsError}</p>
      )}


          <button
            type="button"
            onClick={loadCourseProgress}
            disabled={studentsLoading}
            style={{
              padding: '10px 16px',
              margin: '0 8px 12px 0',
              border: 0,
              borderRadius: '8px',
              background: '#059669',
              color: '#fff',
              cursor: 'pointer'
            }}
          >
            تحديث تقدم الطلاب
          </button>
      <div style={{ margin: '20px 0', padding: '18px', border: '1px solid #ddd', borderRadius: '12px' }}>
        <h3>📊 إحصائيات الكورس</h3>
        <button onClick={loadCourseStatistics} disabled={statisticsLoading}>
          {statisticsLoading ? 'جاري تحميل الإحصائيات...' : 'عرض إحصائيات الكورس'}
        </button>

        {statisticsError && <p style={{ color: 'red' }}>{statisticsError}</p>}

        {courseStatistics && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginTop: '16px' }}>
            <div style={{ padding: '15px', background: '#eef4ff', borderRadius: '10px' }}>
              <h4>الطلاب</h4>
              <strong>{courseStatistics.total_students}</strong>
            </div>
            <div style={{ padding: '15px', background: '#eef4ff', borderRadius: '10px' }}>
              <h4>الدروس</h4>
              <strong>{courseStatistics.total_lessons}</strong>
            </div>
            <div style={{ padding: '15px', background: '#eef4ff', borderRadius: '10px' }}>
              <h4>متوسط التقدم</h4>
              <strong>{courseStatistics.average_progress}%</strong>
            </div>
            <div style={{ padding: '15px', background: '#eef4ff', borderRadius: '10px' }}>
              <h4>محاولات الاختبارات</h4>
              <strong>{courseStatistics.total_attempts}</strong>
            </div>
            <div style={{ padding: '15px', background: '#eef4ff', borderRadius: '10px' }}>
              <h4>نسبة النجاح</h4>
              <strong>{courseStatistics.pass_rate}%</strong>
            </div>
          </div>
        )}
      </div>
      <div style={{ margin: '20px 0', padding: '18px', border: '1px solid #ddd', borderRadius: '12px' }}>
        <h3>⭐ تقييمات الطلاب</h3>

        <button onClick={loadCourseReviews} disabled={reviewsLoading}>
          {reviewsLoading ? 'جاري تحميل التقييمات...' : 'عرض تقييمات الطلاب'}
        </button>

        {reviewsError && (
          <p style={{ color: 'red' }}>{reviewsError}</p>
        )}

        {reviewsSummary && (
          <div style={{ marginTop: '15px' }}>
            <div style={{ padding: '15px', background: '#fff8e7', borderRadius: '10px', marginBottom: '15px' }}>
              <h4>متوسط التقييم</h4>
              <strong style={{ fontSize: '25px' }}>
                {reviewsSummary.average_rating} / 5 ⭐
              </strong>
              <p>إجمالي التقييمات: {reviewsSummary.total_reviews}</p>
            </div>

            {courseReviews.length === 0 ? (
              <p>لا توجد تقييمات لهذا الكورس حتى الآن.</p>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {courseReviews.map(review => (
                  <div key={review.id} style={{ padding: '15px', border: '1px solid #ddd', borderRadius: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <strong>{review.student_name}</strong>
                      <span style={{ color: '#d69e00' }}>
                        {'★'.repeat(Number(review.rating))}
                        {'☆'.repeat(5 - Number(review.rating))}
                      </span>
                    </div>

                    <p style={{ margin: '10px 0' }}>
                      {review.comment || 'لم يكتب الطالب تعليقًا.'}
                    </p>

                    <small style={{ color: '#777' }}>
                      {new Date(review.created_at).toLocaleDateString('ar-EG')}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {studentsLoaded && (
        <div style={{
          marginTop: '12px',
          padding: '15px',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          overflowX: 'auto'
        }}>
          <h4>إجمالي الطلاب: {courseStudents.length}</h4>

          {courseStudents.length === 0 ? (
            <p>لا يوجد طلاب مسجلون في هذا الكورس حتى الآن.</p>
          ) : (
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: '650px'
            }}>
              <thead>
                <tr>
                  {['اسم الطالب', 'اسم المستخدم', 'البريد الإلكتروني', 'رقم الهاتف', 'تاريخ التسجيل', 'الدروس المكتملة', 'الدروس المتبقية', 'نسبة الإنجاز'].map((heading) => (
                    <th key={heading} style={{
                      padding: '10px',
                      border: '1px solid #ddd',
                      background: '#f3f4f6',
                      textAlign: 'right'
                    }}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {courseStudents.map((student) => (
                  <tr key={student.id}>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {student.name}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {student.username}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {student.email || 'غير متوفر'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {student.phone || 'غير متوفر'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {new Date(student.enrolled_at).toLocaleDateString('ar-EG')}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {student.completed_lessons ?? 'لم يتم التحديث'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                      {student.remaining_lessons ?? 'لم يتم التحديث'}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #ddd', minWidth: '130px' }}>
                      {student.progress_percentage !== undefined ? (
                        <>
                          <div style={{ background: '#e5e7eb', borderRadius: '10px', height: '9px', overflow: 'hidden' }}>
                            <div style={{ width: `${student.progress_percentage}%`, background: '#059669', height: '100%' }} />
                          </div>
                          <small>{student.progress_percentage}%</small>
                        </>
                      ) : 'لم يتم التحديث'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <hr />
      <h3>📝 إدارة اختبار الكورس</h3>

      {!courseId ? (
        <p>اختر كورسًا لإدارة اختباره.</p>
      ) : (
        <>
          <form onSubmit={handleQuizSubmit}>
            <label>اسم الاختبار</label>
            <input
              style={courseInputStyle}
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              placeholder="مثال: اختبار الوحدة الأولى"
              required
            />

            <label>نسبة النجاح المطلوبة (%)</label>
            <input
              style={courseInputStyle}
              type="number"
              min="0"
              max="100"
              value={passPercentage}
              onChange={(e) => setPassPercentage(e.target.value)}
              required
            />

            <button
              type="submit"
              disabled={quizSaving}
              style={{
                width: '100%',
                padding: '13px',
                border: 0,
                borderRadius: '9px',
                background: '#2563eb',
                color: 'white',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              {quizSaving ? 'جاري الحفظ...' : '💾 حفظ الاختبار'}
            </button>
          </form>

          {quizId && (
            <form onSubmit={handleQuestionSubmit} style={{
              marginTop: '20px',
              padding: '18px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '12px'
            }}>
              <h4>➕ إضافة سؤال جديد</h4>

              <label>نص السؤال</label>
              <textarea
                style={{ ...courseInputStyle, minHeight: '80px' }}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
              />

              <label>الاختيار A</label>
              <input style={courseInputStyle} value={optionA}
                onChange={(e) => setOptionA(e.target.value)} required />

              <label>الاختيار B</label>
              <input style={courseInputStyle} value={optionB}
                onChange={(e) => setOptionB(e.target.value)} required />

              <label>الاختيار C</label>
              <input style={courseInputStyle} value={optionC}
                onChange={(e) => setOptionC(e.target.value)} required />

              <label>الاختيار D</label>
              <input style={courseInputStyle} value={optionD}
                onChange={(e) => setOptionD(e.target.value)} required />

              <label>الإجابة الصحيحة</label>
              <select
                style={courseInputStyle}
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>

              <button
                type="submit"
                disabled={questionSaving}
                style={{
                  width: '100%',
                  padding: '13px',
                  border: 0,
                  borderRadius: '9px',
                  background: '#059669',
                  color: 'white',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                {questionSaving ? 'جاري إضافة السؤال...' : '➕ إضافة السؤال'}
              </button>
            </form>
          )}

          <div style={{
            marginTop: '22px',
            padding: '18px',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            background: '#ffffff'
          }}>
            <h4>📚 أسئلة الاختبار الحالية</h4>

            <button
              type="button"
              onClick={loadInstructorQuizQuestions}
              disabled={questionsLoading}
              style={{
                padding: '9px 15px',
                border: 0,
                borderRadius: '8px',
                background: '#475569',
                color: 'white',
                cursor: 'pointer',
                marginBottom: '15px'
              }}
            >
              {questionsLoading ? 'جاري التحميل...' : '🔄 تحديث الأسئلة'}
            </button>

            {questionsLoading && <p>جاري تحميل الأسئلة...</p>}

            {!questionsLoading && instructorQuestions.length === 0 && (
              <p>لا توجد أسئلة مضافة لهذا الاختبار حتى الآن.</p>
            )}

            {instructorQuestions.map((question, index) => (
              <div
                key={question.id}
                style={{
                  padding: '15px',
                  marginBottom: '14px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  background: '#f8fafc'
                }}
              >
                <strong>{index + 1}. {question.text}</strong>

                <div style={{ marginTop: '10px', lineHeight: '2' }}>
                  <div>A: {question.option_a}</div>
                  <div>B: {question.option_b}</div>
                  <div>C: {question.option_c}</div>
                  <div>D: {question.option_d}</div>
                  <div style={{ color: '#15803d', fontWeight: 'bold' }}>
                    الإجابة الصحيحة: {question.correct_answer}
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  gap: '10px',
                  marginTop: '12px',
                  flexWrap: 'wrap'
                }}>
                  <button
                    type="button"
                    onClick={() => handleEditQuestion(question)}
                    disabled={questionActionLoading}
                    style={{
                      padding: '9px 16px',
                      border: 0,
                      borderRadius: '7px',
                      background: '#2563eb',
                      color: 'white',
                      cursor: 'pointer'
                    }}
                  >
                    ✏️ تعديل
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(question.id)}
                    disabled={questionActionLoading}
                    style={{
                      padding: '9px 16px',
                      border: 0,
                      borderRadius: '7px',
                      background: '#dc2626',
                      color: 'white',
                      cursor: 'pointer'
                    }}
                  >
                    🗑️ حذف
                  </button>
                </div>

                {editingQuestionId === question.id && (
                  <form
                    onSubmit={handleUpdateQuestion}
                    style={{
                      marginTop: '15px',
                      padding: '15px',
                      background: '#eff6ff',
                      borderRadius: '9px'
                    }}
                  >
                    <h4>✏️ تعديل السؤال</h4>

                    <label>نص السؤال</label>
                    <textarea
                      style={{ ...courseInputStyle, minHeight: '80px' }}
                      value={editQuestion.text}
                      onChange={(e) => setEditQuestion({
                        ...editQuestion,
                        text: e.target.value
                      })}
                      required
                    />

                    {['a', 'b', 'c', 'd'].map((letter) => (
                      <div key={letter}>
                        <label>الاختيار {letter.toUpperCase()}</label>
                        <input
                          style={courseInputStyle}
                          value={editQuestion[`option_${letter}`]}
                          onChange={(e) => setEditQuestion({
                            ...editQuestion,
                            [`option_${letter}`]: e.target.value
                          })}
                          required
                        />
                      </div>
                    ))}

                    <label>الإجابة الصحيحة</label>
                    <select
                      style={courseInputStyle}
                      value={editQuestion.correct_answer}
                      onChange={(e) => setEditQuestion({
                        ...editQuestion,
                        correct_answer: e.target.value
                      })}
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>

                    <button
                      type="submit"
                      disabled={questionActionLoading}
                      style={{
                        padding: '11px 18px',
                        border: 0,
                        borderRadius: '8px',
                        background: '#059669',
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      {questionActionLoading ? 'جاري الحفظ...' : '💾 حفظ التعديل'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingQuestionId(null)}
                      style={{
                        padding: '11px 18px',
                        marginRight: '8px',
                        border: 0,
                        borderRadius: '8px',
                        background: '#64748b',
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      إلغاء
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
          {quizMessage && (
            <p style={{
              color: quizError ? '#dc2626' : '#15803d',
              fontWeight: 'bold'
            }}>
              {quizMessage}
            </p>
          )}
        </>
      )}

      {/* نتائج الطلاب */}
      <hr />
      <h3>📊 نتائج الطلاب في الاختبار</h3>

      <button
        type="button"
        onClick={loadQuizResults}
        disabled={!courseId || resultsLoading}
        style={{
          padding: '12px 20px',
          border: 0,
          borderRadius: '8px',
          background: '#7c3aed',
          color: 'white',
          fontWeight: 'bold',
          cursor: 'pointer',
          marginBottom: '15px'
        }}
      >
        {resultsLoading ? 'جاري تحميل النتائج...' : '📊 عرض نتائج الطلاب / تحديث'}
      </button>

      {resultsError && (
        <p style={{ color: '#dc2626', fontWeight: 'bold' }}>
          {resultsError}
        </p>
      )}

      {quizResults && (
        <div style={{
          marginTop: '12px',
          padding: '15px',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          overflowX: 'auto'
        }}>
          {!quizResults.quiz ? (
            <p>لم يتم إنشاء اختبار لهذا الكورس بعد.</p>
          ) : (
            <>
              <h4>{quizResults.quiz.title}</h4>
              <p>نسبة النجاح المطلوبة: {quizResults.quiz.pass_percentage}%</p>
              <p>إجمالي المحاولات: {quizResults.total_attempts}</p>

              {quizResults.attempts.length === 0 ? (
                <p>لا توجد محاولات من الطلاب حتى الآن.</p>
              ) : (
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  minWidth: '650px',
                  textAlign: 'center'
                }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={{ padding: '10px', border: '1px solid #ddd' }}>الطالب</th>
                      <th style={{ padding: '10px', border: '1px solid #ddd' }}>الدرجة</th>
                      <th style={{ padding: '10px', border: '1px solid #ddd' }}>النسبة</th>
                      <th style={{ padding: '10px', border: '1px solid #ddd' }}>النتيجة</th>
                      <th style={{ padding: '10px', border: '1px solid #ddd' }}>تاريخ المحاولة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizResults.attempts.map((attempt) => (
                      <tr key={attempt.id}>
                        <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                          {attempt.student_name}
                        </td>
                        <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                          {attempt.score} / {attempt.total_questions}
                        </td>
                        <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                          {Number(attempt.percentage).toFixed(1)}%
                        </td>
                        <td style={{
                          padding: '10px',
                          border: '1px solid #ddd',
                          color: attempt.passed ? '#15803d' : '#dc2626',
                          fontWeight: 'bold'
                        }}>
                          {attempt.passed ? 'ناجح' : 'راسب'}
                        </td>
                        <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                          {new Date(attempt.attempted_at).toLocaleString('ar-EG')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      )}
      {/* إدارة الدروس */}
      <h3>📖 دروس الكورس الحالي ({lessons.length})</h3>

      {lessons.length === 0 ? (
        <p>لا توجد دروس في هذا الكورس حتى الآن.</p>
      ) : (
        lessons.map((lesson) => (
          <div
            key={lesson.id}
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: '12px',
              padding: '15px',
              marginBottom: '12px',
              background: '#f8fafc',
            }}
          >
            <h4>
              {lesson.order}. {lesson.title}
            </h4>

            <p style={{ color: '#64748b' }}>
              {lesson.description}
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleEditLesson(lesson)}
                style={{
                  padding: '9px 16px',
                  border: 0,
                  borderRadius: '8px',
                  background: '#2563eb',
                  color: 'white',
                  cursor: 'pointer',
                }}
              >
                ✏️ تعديل
              </button>

              <button
                type="button"
                onClick={() => handleDeleteLesson(lesson.id)}
                style={{
                  padding: '9px 16px',
                  border: 0,
                  borderRadius: '8px',
                  background: '#dc2626',
                  color: 'white',
                  cursor: 'pointer',
                }}
              >
                🗑️ حذف
              </button>
            </div>
          </div>
        ))
      )}

      <hr />

      {/* إضافة وتعديل درس */}
      <div id="lesson-form">
        <h3>
          {editingId ? '✏️ تعديل الدرس' : '➕ إضافة درس جديد'}
        </h3>

        <form onSubmit={handleLessonSubmit}>
          <label>عنوان الدرس</label>

          <input
            style={courseInputStyle}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: Python Functions"
            required
          />

          <label>وصف الدرس</label>

          <textarea
            style={{
              ...courseInputStyle,
              minHeight: '90px',
            }}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="اكتب وصف الدرس"
          />

          <label>رابط فيديو YouTube</label>

          <input
            style={courseInputStyle}
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            required
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px',
              border: 0,
              borderRadius: '9px',
              background: '#2563eb',
              color: 'white',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            {loading
              ? 'جاري الحفظ...'
              : editingId
                ? '💾 حفظ تعديلات الدرس'
                : '➕ إضافة الدرس'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetLessonForm}
              style={{
                width: '100%',
                padding: '12px',
                marginTop: '10px',
                border: '1px solid #cbd5e1',
                borderRadius: '9px',
                background: '#f1f5f9',
                cursor: 'pointer',
              }}
            >
              إلغاء التعديل
            </button>
          )}

          {message && (
            <p
              style={{
                color: error ? '#dc2626' : '#15803d',
                fontWeight: 'bold',
              }}
            >
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  )
}

export default InstructorDashboard
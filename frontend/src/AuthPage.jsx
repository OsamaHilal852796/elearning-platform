import { useState } from 'react'
import './AuthPage.css'

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api')

export default function AuthPage({ onLogin, onBack, startWithRegister = false }) {
  const [isRegister, setIsRegister] = useState(startWithRegister)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()

    if (loading) return

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch(
        `${API}/auth/${isRegister ? 'register' : 'login'}/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            username: username.trim(),
            password,
            role,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'حدث خطأ، حاول مرة أخرى')
      }

      setSuccess('تم بنجاح! جاري الدخول إلى المنصة...')

      setTimeout(() => {
        onLogin(data.user)
      }, 700)

    } catch (err) {
      setError(err.message || 'تعذر الاتصال بالسيرفر')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">

        <button
          className="auth-back"
          type="button"
          onClick={onBack}
        >
          ← العودة للمنصة
        </button>

        <div className="auth-logo">EduPlatform</div>

        <h1>{isRegister ? 'إنشاء حساب جديد' : 'أهلاً بعودتك!'}</h1>

        <p className="auth-subtitle">
          {isRegister
            ? 'أنشئ حسابك وابدأ رحلة التعلم'
            : 'سجل دخولك لمتابعة رحلتك التعليمية'}
        </p>

        <form onSubmit={handleSubmit}>

          <label>اسم المستخدم</label>
          <input
            type="text"
            placeholder="أدخل اسم المستخدم"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />

          <label>كلمة المرور</label>
          <input
            type="password"
            placeholder="أدخل كلمة المرور"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />

          {isRegister && (
            <>
              <label>نوع الحساب</label>

              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="student">طالب</option>
                <option value="instructor">مدرس</option>
              </select>
            </>
          )}

          {error && (
            <div className="auth-error">
              {error}
            </div>
          )}

          {success && (
            <div className="auth-success">
              {success}
            </div>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? 'برجاء الانتظار...'
              : isRegister
                ? 'إنشاء الحساب'
                : 'تسجيل الدخول'}
          </button>

        </form>

        <div className="auth-switch">
          {isRegister ? 'لديك حساب بالفعل؟' : 'ليس لديك حساب؟'}

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setIsRegister(!isRegister)
              setError('')
              setSuccess('')
              setPassword('')
            }}
          >
            {isRegister ? 'تسجيل الدخول' : 'إنشاء حساب'}
          </button>
        </div>

      </div>
    </div>
  )
}
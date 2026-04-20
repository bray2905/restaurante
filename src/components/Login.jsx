import { useEffect, useState } from 'react'
import { auth } from '../services/supabase.js'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (localStorage.getItem('primitivos_admin_logged') === 'true') {
      window.location.hash = '#admin'
    }
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const result = await auth.loginAdmin(username.trim(), password)

      if (result.success) {
        localStorage.setItem('primitivos_admin_logged', 'true')
        localStorage.setItem('primitivos_admin_user', result.user.username)
        localStorage.setItem('primitivos_admin_rol', result.user.rol)
        window.location.hash = '#admin'
      } else {
        throw new Error('Credenciales incorrectas')
      }
    } catch (err) {
      console.error('Error de login:', err)
      setError(err.message)
      setPassword('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-wrapper">
        <div className="login-logo">
          <h1>PRIMITIVOS</h1>
          <p>Sistema de Administración</p>
        </div>
        <div className="login-card">
          <h2 className="login-title">
            <i className="fas fa-lock" /> Acceso Restringido
          </h2>
          <form id="loginForm" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">
                <i className="fas fa-user" /> Usuario
              </label>
              <div className="input-wrapper">
                <i className="fas fa-user input-icon" />
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="Ingrese su usuario"
                  autoComplete="username"
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="password">
                <i className="fas fa-key" /> Contraseña
              </label>
              <div className="input-wrapper">
                <i className="fas fa-key input-icon" />
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Ingrese su contraseña"
                  autoComplete="current-password"
                />
              </div>
            </div>
            <button type="submit" className="btn-login" id="btnSubmit" disabled={loading}>
              <i className={loading ? 'fas fa-spinner fa-spin' : 'fas fa-sign-in-alt'} />
              {loading ? 'Verificando...' : 'Ingresar al Sistema'}
            </button>
            <div className="error-msg" style={{ display: error ? 'block' : 'none' }} id="errorMsg">
              <i className="fas fa-exclamation-circle" /> <span id="errorText">{error}</span>
            </div>
          </form>
        </div>
        <div className="back-link">
          <a href="/#"> <i className="fas fa-arrow-left" /> Volver al sitio web</a>
        </div>
      </div>
    </div>
  )
}

export default Login
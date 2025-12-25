import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './Auth.css'

const Login = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    totp: ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Only include TOTP if it's provided (not empty)
    const loginData = {
      username: formData.username,
      password: formData.password
    }
    
    // Only add TOTP if user provided one
    if (formData.totp && formData.totp.trim() !== '') {
      loginData.totp = formData.totp.trim()
    }

    const result = await login(loginData)
    setLoading(false)

    if (result.success) {
      navigate('/dashboard')
    } else {
      setError(result.error)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Login to SecureAccess</h1>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              placeholder="Enter your username"
            />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter your password"
            />
          </div>

          <div className="input-group">
            <label htmlFor="totp">TOTP Code (Optional - Leave Empty to Skip)</label>
            <input
              type="text"
              id="totp"
              name="totp"
              value={formData.totp}
              onChange={handleChange}
              placeholder="Leave empty or enter 6-digit code"
              maxLength="6"
            />
            <small style={{ color: '#28a745', marginTop: '0.5rem', display: 'block', fontWeight: '600' }}>
              ✓ You can login without TOTP in development mode - just leave this field empty
            </small>
          </div>

          {error && (
            <div className="error-message">
              <strong>{error}</strong>
              {error === 'Invalid credentials' && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
                  <p>This could mean:</p>
                  <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                    <li>Username doesn't exist - make sure you registered first</li>
                    <li>Password is incorrect - check for typos or caps lock</li>
                    <li>Account might be locked - try again later</li>
                  </ul>
                  <p style={{ marginTop: '0.5rem' }}>
                    <strong>Tip:</strong> Make sure you're using the exact username and password you used during registration.
                  </p>
                </div>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <p style={{ color: '#666' }}>
            Don't have an account? <Link to="/register" style={{ color: '#667eea', fontWeight: '600' }}>Register</Link>
          </p>
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#fff3cd', borderRadius: '8px', fontSize: '0.875rem' }}>
            <strong>💡 Troubleshooting Tips:</strong>
            <ul style={{ textAlign: 'left', marginTop: '0.5rem', marginLeft: '1.5rem' }}>
              <li>Check if Caps Lock is on</li>
              <li>Make sure you registered an account first</li>
              <li>Password is case-sensitive</li>
              <li>Username is case-sensitive</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login


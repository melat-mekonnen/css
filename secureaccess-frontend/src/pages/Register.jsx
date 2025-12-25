import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import TOTPSetup from '../components/TOTPSetup'
import './Auth.css'

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    label: 'Public',
    department: 'IT',
    captchaToken: 'valid-captcha-token'
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showTOTP, setShowTOTP] = useState(false)
  const [totpData, setTotpData] = useState(null)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long')
      setLoading(false)
      return
    }

    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      setError('Password must contain at least one lowercase letter, one uppercase letter, and one digit')
      setLoading(false)
      return
    }

    const { confirmPassword, department, ...registerData } = formData

    // Add department to attributes for ABAC testing
    registerData.attributes = { department }

    console.log('Attempting to register with data:', { ...registerData, password: '***' })

    const result = await register(registerData)
    setLoading(false)

    if (result.success) {
      setSuccess('Registration successful!')
      
      // Show TOTP setup if available
      if (result.data?.otpAuth) {
        setTotpData({
          otpAuthUrl: result.data.otpAuth,
          username: formData.username
        })
        setShowTOTP(true)
      }
      
      // Auto-redirect after showing TOTP or after delay
      if (result.data?.verificationUrl) {
        setTimeout(() => {
          navigate(`/verify-email?token=${result.data.emailVerificationToken}`)
        }, 10000) // Give time to see TOTP setup
      } else {
        setTimeout(() => {
          navigate('/login')
        }, 10000) // Give time to see TOTP setup
      }
    } else {
      const errorMsg = result.error || 'Registration failed. Please check your connection and try again.'
      setError(errorMsg)
      console.error('Registration failed:', result.error)
      console.error('Full error details:', result)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Create Account</h1>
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
              placeholder="Choose a username"
            />
          </div>

          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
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
              placeholder="At least 6 characters with uppercase, lowercase, and digit"
            />
            <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
              Must contain: uppercase, lowercase, and digit
            </small>
          </div>

          <div className="input-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              placeholder="Confirm your password"
            />
          </div>

          <div className="input-group">
            <label htmlFor="label">Label</label>
            <select
              id="label"
              name="label"
              value={formData.label}
              onChange={handleChange}
            >
              <option value="Public">Public</option>
              <option value="Private">Private</option>
              <option value="Confidential">Confidential</option>
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="department">Department</label>
            <select
              id="department"
              name="department"
              value={formData.department}
              onChange={handleChange}
            >
              <option value="IT">IT</option>
              <option value="Engineering">Engineering</option>
              <option value="HR">HR</option>
              <option value="Finance">Finance</option>
              <option value="Marketing">Marketing</option>
            </select>
            <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
              Department for ABAC (Attribute-Based Access Control) testing
            </small>
          </div>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          {!showTOTP && (
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Registering...' : 'Register'}
            </button>
          )}
        </form>

        {showTOTP && totpData && (
          <TOTPSetup otpAuthUrl={totpData.otpAuthUrl} username={totpData.username} />
        )}

        {showTOTP && (
          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Continue to Login
            </button>
          </div>
        )}

        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <p style={{ color: '#666' }}>
            Already have an account? <Link to="/login" style={{ color: '#667eea', fontWeight: '600' }}>Login</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register


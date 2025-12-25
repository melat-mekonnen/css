import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { authAPI } from '../services/api'
import './Auth.css'

const VerifyEmail = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState('verifying')
  const [message, setMessage] = useState('')
  const token = searchParams.get('token')

  useEffect(() => {
    if (token) {
      verifyEmail()
    } else {
      setStatus('error')
      setMessage('No verification token provided')
    }
  }, [token])

  const verifyEmail = async () => {
    try {
      const response = await authAPI.verifyEmail(token)
      setStatus('success')
      setMessage(response.data.message || 'Email verified successfully!')
      setTimeout(() => {
        navigate('/login')
      }, 3000)
    } catch (error) {
      setStatus('error')
      setMessage(error.response?.data?.error || 'Failed to verify email')
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Email Verification</h1>
        {status === 'verifying' && (
          <div>
            <p>Verifying your email...</p>
          </div>
        )}
        {status === 'success' && (
          <div>
            <div className="success-message" style={{ fontSize: '1rem', marginBottom: '1rem' }}>
              {message}
            </div>
            <p style={{ color: '#666' }}>Redirecting to login page...</p>
          </div>
        )}
        {status === 'error' && (
          <div>
            <div className="error-message" style={{ fontSize: '1rem', marginBottom: '1rem' }}>
              {message}
            </div>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              Go to Login
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default VerifyEmail









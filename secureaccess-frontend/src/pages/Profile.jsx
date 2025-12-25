import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { authAPI } from '../services/api'
import Navbar from '../components/Navbar'
import './Page.css'

const Profile = () => {
  const { user, refreshUser } = useAuth()
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showResendVerification, setShowResendVerification] = useState(false)
  const [resendEmail, setResendEmail] = useState('')
  const [resendLoading, setResendLoading] = useState(false)

  useEffect(() => {
    if (user && !user.emailVerified) {
      setShowResendVerification(true)
      setResendEmail(user.email)
    }
  }, [user])

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    })
    setError('')
    setSuccess('')
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match')
      setLoading(false)
      return
    }

    if (passwordData.newPassword.length < 6) {
      setError('Password must be at least 6 characters long')
      setLoading(false)
      return
    }

    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordData.newPassword)) {
      setError('Password must contain at least one lowercase letter, one uppercase letter, and one digit')
      setLoading(false)
      return
    }

    try {
      const { confirmPassword, ...changeData } = passwordData
      await authAPI.changePassword(changeData)
      setSuccess('Password changed successfully!')
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      })
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  const handleResendVerification = async () => {
    setResendLoading(true)
    setError('')
    setSuccess('')
    try {
      const response = await authAPI.resendVerification(resendEmail)
      setSuccess(response.data.message || 'Verification email sent!')
      if (response.data.verificationUrl) {
        setSuccess(`Verification link: ${response.data.verificationUrl}`)
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to resend verification email')
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <div className="page-container">
      <Navbar />
      <div className="page-content">
        <h1>Profile</h1>

        <div className="card">
          <h2>User Information</h2>
          <div style={{ marginTop: '1rem' }}>
            <p><strong>Username:</strong> {user?.username}</p>
            <p><strong>Email:</strong> {user?.email}</p>
            <p><strong>Label:</strong> <span className="badge badge-info">{user?.label}</span></p>
            <p><strong>Email Verified:</strong> {user?.emailVerified ? (
              <span className="badge badge-success">Yes</span>
            ) : (
              <span className="badge badge-warning">No</span>
            )}</p>
            {user?.roles && user.roles.length > 0 && (
              <div>
                <strong>Roles: </strong>
                {user.roles.map((r, idx) => (
                  <span key={idx} className="badge badge-success" style={{ marginLeft: '0.5rem' }}>
                    {r.role?.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {showResendVerification && (
          <div className="card">
            <h2>Email Verification</h2>
            <p style={{ marginBottom: '1rem', color: '#666' }}>
              Your email is not verified. Please verify your email to access all features.
            </p>
            <div className="input-group">
              <input
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="Email address"
                style={{ marginBottom: '1rem' }}
              />
              <button
                onClick={handleResendVerification}
                className="btn btn-primary"
                disabled={resendLoading}
              >
                {resendLoading ? 'Sending...' : 'Resend Verification Email'}
              </button>
            </div>
          </div>
        )}

        <div className="card">
          <h2>Change Password</h2>
          <form onSubmit={handlePasswordSubmit}>
            <div className="input-group">
              <label htmlFor="currentPassword">Current Password</label>
              <input
                type="password"
                id="currentPassword"
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="newPassword">New Password</label>
              <input
                type="password"
                id="newPassword"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                required
                placeholder="At least 6 characters with uppercase, lowercase, and digit"
              />
            </div>

            <div className="input-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                required
              />
            </div>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Changing Password...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Profile









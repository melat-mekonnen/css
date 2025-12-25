import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './Navbar.css'

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="navbar-brand">
        SecureAccess
      </Link>
      <div className="navbar-nav">
        <Link to="/dashboard" className="nav-link">Dashboard</Link>
        <Link to="/profile" className="nav-link">Profile</Link>
        <Link to="/resources" className="nav-link">Resources</Link>
        <Link to="/access-test" className="nav-link">Access Test</Link>
        {isAdmin() && (
          <>
            <Link to="/users" className="nav-link">Users</Link>
            <Link to="/devices" className="nav-link">Devices</Link>
          </>
        )}
        <span className="nav-user">Welcome, {user?.username}</span>
        <button onClick={handleLogout} className="btn btn-secondary" style={{ marginLeft: '1rem' }}>
          Logout
        </button>
      </div>
    </nav>
  )
}

export default Navbar


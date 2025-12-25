import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { userAPI, adminAPI } from '../services/api'
import Navbar from '../components/Navbar'
import './Dashboard.css'

const Dashboard = () => {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState({
    totalUsers: 0,
    recentLogs: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      if (isAdmin()) {
        const [usersResponse, logsResponse] = await Promise.all([
          userAPI.listUsers(),
          adminAPI.getLogs(10)
        ])
        setStats({
          totalUsers: usersResponse.data.length,
          recentLogs: logsResponse.data
        })
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dashboard-container">
      <Navbar />
      <div className="dashboard-content">
        <h1>Dashboard</h1>
        
        <div className="welcome-card card">
          <h2>Welcome, {user?.username}!</h2>
          <p>Email: {user?.email}</p>
          <p>Label: <span className="badge badge-info">{user?.label}</span></p>
          <p>Email Verified: {user?.emailVerified ? (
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

        {isAdmin() && (
          <div className="stats-grid">
            <div className="stat-card card">
              <h3>Total Users</h3>
              <p className="stat-number">{stats.totalUsers}</p>
            </div>
          </div>
        )}

        {isAdmin() && stats.recentLogs.length > 0 && (
          <div className="card">
            <h2>Recent Activity</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Username</th>
                  <th>IP Address</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.action}</td>
                    <td>{log.username}</td>
                    <td>{log.ip}</td>
                    <td>{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="quick-actions card">
          <h2>Quick Actions</h2>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <a href="/profile" className="btn btn-primary">View Profile</a>
            <a href="/resources" className="btn btn-primary">Manage Resources</a>
            {isAdmin() && (
              <>
                <a href="/users" className="btn btn-primary">Manage Users</a>
                <a href="/devices" className="btn btn-primary">Manage Devices</a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard









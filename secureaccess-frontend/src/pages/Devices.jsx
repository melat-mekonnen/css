import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { deviceAPI } from '../services/api'
import Navbar from '../components/Navbar'
import './Page.css'

const Devices = () => {
  const { isAdmin } = useAuth()
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    deviceType: 'access_control'
  })
  const [selectedDevice, setSelectedDevice] = useState(null)
  const [deviceLogs, setDeviceLogs] = useState([])

  useEffect(() => {
    // Devices would be loaded from a list endpoint if available
    // For now, we'll show the create form
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await deviceAPI.register(formData)
      setDevices([...devices, response.data])
      setFormData({ name: '', location: '', deviceType: 'access_control' })
      setShowCreateForm(false)
      alert('Device registered successfully!')
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to register device')
    } finally {
      setLoading(false)
    }
  }

  const handleViewLogs = async (deviceId) => {
    try {
      const response = await deviceAPI.getLogs(deviceId)
      setDeviceLogs(response.data)
      setSelectedDevice(deviceId)
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to load device logs')
    }
  }

  if (!isAdmin()) {
    return (
      <div className="page-container">
        <Navbar />
        <div className="page-content">
          <div className="card">
            <h2>Access Denied</h2>
            <p>You need admin privileges to access this page.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <Navbar />
      <div className="page-content">
        <h1>Device Management</h1>

        {error && <div className="error-message card">{error}</div>}

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Devices</h2>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="btn btn-primary"
            >
              {showCreateForm ? 'Cancel' : 'Register Device'}
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreate} style={{ marginBottom: '2rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px' }}>
              <div className="input-group">
                <label htmlFor="name">Device Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label htmlFor="location">Location</label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label htmlFor="deviceType">Device Type</label>
                <select
                  id="deviceType"
                  name="deviceType"
                  value={formData.deviceType}
                  onChange={(e) => setFormData({ ...formData, deviceType: e.target.value })}
                >
                  <option value="access_control">Access Control</option>
                  <option value="sensor">Sensor</option>
                  <option value="camera">Camera</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Registering...' : 'Register Device'}
              </button>
            </form>
          )}

          {devices.length === 0 ? (
            <p style={{ color: '#666' }}>No devices registered yet. Register one to get started!</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => (
                  <tr key={device.id}>
                    <td>{device.id}</td>
                    <td>{device.name}</td>
                    <td>{device.location}</td>
                    <td>{device.deviceType}</td>
                    <td>
                      <button
                        onClick={() => handleViewLogs(device.id)}
                        className="btn btn-secondary"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                      >
                        View Logs
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selectedDevice && deviceLogs.length > 0 && (
          <div className="card">
            <h2>Device Logs (Device ID: {selectedDevice})</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Badge ID</th>
                  <th>Allowed</th>
                  <th>Reason</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {deviceLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.id}</td>
                    <td>{log.badgeId}</td>
                    <td>
                      {log.allowed ? (
                        <span className="badge badge-success">Yes</span>
                      ) : (
                        <span className="badge badge-danger">No</span>
                      )}
                    </td>
                    <td>{log.reason || '-'}</td>
                    <td>{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              onClick={() => {
                setSelectedDevice(null)
                setDeviceLogs([])
              }}
              className="btn btn-secondary"
              style={{ marginTop: '1rem' }}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Devices









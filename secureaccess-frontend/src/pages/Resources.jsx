import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { resourceAPI, accessTestAPI, userAPI } from '../services/api'
import Navbar from '../components/Navbar'
import './Page.css'

const Resources = () => {
  const { user } = useAuth()
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    data: '',
    label: 'Public',
    type: 'document',
    accessTimeFrom: '',
    accessTimeTo: '',
    accessTimeFromPeriod: 'AM',
    accessTimeToPeriod: 'PM'
  })
  const [selectedResource, setSelectedResource] = useState(null)
  const [showPermissions, setShowPermissions] = useState(null)
  const [permissions, setPermissions] = useState([])
  const [users, setUsers] = useState([])
  const [showGrantForm, setShowGrantForm] = useState(false)
  const [grantForm, setGrantForm] = useState({
    userId: '',
    actions: 'read'
  })
  const [showTimeEditForm, setShowTimeEditForm] = useState(false)
  const [timeEditForm, setTimeEditForm] = useState({
    accessTimeFrom: '',
    accessTimeTo: '',
    accessTimeFromPeriod: 'AM',
    accessTimeToPeriod: 'PM'
  })

  // Helper function to convert 12-hour format to 24-hour format
  const convert12To24Hour = (time12, period) => {
    if (!time12) return ''
    const [hours, minutes] = time12.split(':').map(Number)
    let hours24 = hours
    
    if (period.toUpperCase() === 'PM' && hours !== 12) {
      hours24 = hours + 12
    } else if (period.toUpperCase() === 'AM' && hours === 12) {
      hours24 = 0
    }
    
    return `${String(hours24).padStart(2, '0')}:${String(minutes || 0).padStart(2, '0')}`
  }

  // Helper function to convert 24-hour format to 12-hour format
  const convert24To12Hour = (time24) => {
    if (!time24) return { time: '', period: 'AM' }
    const [hours24, minutes] = time24.split(':').map(Number)
    let hours12 = hours24
    let period = 'AM'
    
    if (hours24 === 0) {
      hours12 = 12
      period = 'AM'
    } else if (hours24 === 12) {
      hours12 = 12
      period = 'PM'
    } else if (hours24 > 12) {
      hours12 = hours24 - 12
      period = 'PM'
    } else {
      hours12 = hours24
      period = 'AM'
    }
    
    return { time: `${hours12}:${String(minutes || 0).padStart(2, '0')}`, period }
  }

  useEffect(() => {
    loadResources()
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const response = await userAPI.listUsersForPermissions()
      setUsers(response.data)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  const loadResources = async () => {
    try {
      // Load resources from access test endpoint which lists all resources
      const response = await accessTestAPI.listResources()
      console.log('Loaded resources:', response.data)
      // Log rules for each resource
      response.data.forEach(resource => {
        if (resource.rules && resource.rules.length > 0) {
          console.log(`Resource ${resource.id} (${resource.name}) has rules:`, resource.rules)
        }
      })
      setResources(response.data)
    } catch (error) {
      console.error('Failed to load resources:', error)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    // Validate form
    if (!formData.name || !formData.name.trim()) {
      setError('Resource name is required')
      setLoading(false)
      return
    }

    if (!formData.data || !formData.data.trim()) {
      setError('Resource data/content is required')
      setLoading(false)
      return
    }

    try {
      console.log('Creating resource with form data:', formData)
      const createData = {
        name: formData.name.trim(),
        data: formData.data.trim(),
        label: formData.label || 'Public',
        attributes: {
          type: formData.type || 'document',
          department: formData.department || 'IT'
        }
      }
      
      // Add time restrictions if provided (both must be set)
      // Convert 12-hour format (AM/PM) to 24-hour format
      if (formData.accessTimeFrom && formData.accessTimeTo && 
          formData.accessTimeFrom.trim() !== '' && formData.accessTimeTo.trim() !== '') {
        // formData.accessTimeFrom/To are already 24-hour format
        createData.accessTimeFrom = formData.accessTimeFrom.trim()
        createData.accessTimeTo = formData.accessTimeTo.trim()
        console.log('Adding time restrictions:', { 
          from12: `${convert24To12Hour(formData.accessTimeFrom).time} ${formData.accessTimeFromPeriod}`,
          to12: `${convert24To12Hour(formData.accessTimeTo).time} ${formData.accessTimeToPeriod}`,
          from24: createData.accessTimeFrom, 
          to24: createData.accessTimeTo 
        })
      } else {
        console.log('No time restrictions provided')
      }
      
      console.log('Sending create request with data:', createData)
      const response = await resourceAPI.create(createData)
      console.log('Resource created:', response.data)
      console.log('Resource rules:', response.data.rules)
      setFormData({ name: '', data: '', label: 'Public', type: 'document', department: 'IT', accessTimeFrom: '', accessTimeTo: '', accessTimeFromPeriod: 'AM', accessTimeToPeriod: 'PM' })
      setShowCreateForm(false)
      setError('')
      setSuccess(`Resource "${response.data.name}" created successfully!`)
      setTimeout(() => setSuccess(''), 5000)
      // Reload resources to get updated list with rules
      await loadResources()
    } catch (error) {
      console.error('Error creating resource:', error)
      let errorMessage = 'Failed to create resource'
      
      if (error.response) {
        errorMessage = error.response.data?.error || error.response.statusText || errorMessage
        if (error.response.status === 401) {
          errorMessage = 'You are not logged in. Please login and try again.'
        } else if (error.response.status === 403) {
          errorMessage = 'You do not have permission to create resources.'
        } else if (error.response.status === 500) {
          errorMessage = 'Server error. Check if backend is running and database is connected.'
        }
      } else if (error.request) {
        errorMessage = 'Cannot connect to server. Make sure backend is running on http://localhost:5000'
      } else {
        errorMessage = error.message || errorMessage
      }
      
      setError(errorMessage)
      console.error('Full error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      })
    } finally {
      setLoading(false)
    }
  }

  const handleView = async (id) => {
    try {
      const response = await resourceAPI.get(id)
      setSelectedResource(response.data)
      setShowPermissions(null)
      setShowTimeEditForm(false)
      
      // Pre-fill time edit form with existing time rule if present
      const timeRule = response.data.rules?.find(r => r.type === 'time' && r.active)
      if (timeRule) {
        const from24 = timeRule.expression?.from || '';
        const to24 = timeRule.expression?.to || '';        const from12 = convert24To12Hour(from24)
        const to12 = convert24To12Hour(to24)
        setTimeEditForm({
          accessTimeFrom: from24,
          accessTimeTo: to24,
          accessTimeFromPeriod: from12.period,
          accessTimeToPeriod: to12.period
        })
      } else {
        setTimeEditForm({ accessTimeFrom: '', accessTimeTo: '', accessTimeFromPeriod: 'AM', accessTimeToPeriod: 'PM' })
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to load resource')
    }
  }

  const handleUpdateTimeRestrictions = async (resourceId) => {
    if (!timeEditForm.accessTimeFrom || !timeEditForm.accessTimeTo) {
      setError('Both start and end times are required')
      return
    }

    setLoading(true)
    setError('')
    
    try {
      // Convert 12-hour format to 24-hour format before sending to backend
      const updateData = {
        accessTimeFrom: convert12To24Hour(timeEditForm.accessTimeFrom.trim(), timeEditForm.accessTimeFromPeriod),
        accessTimeTo: convert12To24Hour(timeEditForm.accessTimeTo.trim(), timeEditForm.accessTimeToPeriod)
      }
      
      console.log('Updating time restrictions:', updateData)
      const response = await resourceAPI.update(resourceId, updateData)
      console.log('Resource updated:', response.data)
      
      setSuccess('Time restrictions updated successfully!')
      setTimeout(() => setSuccess(''), 3000)
      setShowTimeEditForm(false)
      
      // Reload the resource to show updated rules
      await handleView(resourceId)
      await loadResources()
    } catch (error) {
      console.error('Error updating time restrictions:', error)
      setError(error.response?.data?.error || 'Failed to update time restrictions')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveTimeRestrictions = async (resourceId) => {
    if (!window.confirm('Are you sure you want to remove time restrictions? The resource will be accessible 24/7.')) {
      return
    }

    setLoading(true)
    setError('')
    
    try {
      const updateData = {
        accessTimeFrom: null,
        accessTimeTo: null
      }
      
      console.log('Removing time restrictions')
      const response = await resourceAPI.update(resourceId, updateData)
      console.log('Time restrictions removed:', response.data)
      
      setSuccess('Time restrictions removed successfully!')
      setTimeout(() => setSuccess(''), 3000)
      setShowTimeEditForm(false)
      
      // Reload the resource
      await handleView(resourceId)
      await loadResources()
    } catch (error) {
      console.error('Error removing time restrictions:', error)
      setError(error.response?.data?.error || 'Failed to remove time restrictions')
    } finally {
      setLoading(false)
    }
  }

  const handleViewPermissions = async (resourceId) => {
    try {
      const response = await resourceAPI.getPermissions(resourceId)
      setPermissions(response.data)
      setShowPermissions(resourceId)
      setSelectedResource(null)
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to load permissions')
    }
  }

  const handleGrantPermission = async (resourceId) => {
    if (!grantForm.userId) {
      setError('Please select a user')
      return
    }

    try {
      await resourceAPI.addPermission(resourceId, {
        granteeUserId: parseInt(grantForm.userId),
        actions: grantForm.actions
      })
      setSuccess(`Permission granted successfully!`)
      setGrantForm({ userId: '', actions: 'read' })
      setShowGrantForm(false)
      setTimeout(() => setSuccess(''), 3000)
      await handleViewPermissions(resourceId)
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to grant permission')
    }
  }

  const handleRevokePermission = async (resourceId, permissionId) => {
    if (!window.confirm('Are you sure you want to revoke this permission?')) {
      return
    }

    try {
      await resourceAPI.deletePermission(resourceId, permissionId)
      setSuccess('Permission revoked successfully!')
      setTimeout(() => setSuccess(''), 3000)
      await handleViewPermissions(resourceId)
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to revoke permission')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this resource?')) {
      return
    }

    try {
      await resourceAPI.delete(id)
      setResources(resources.filter((r) => r.id !== id))
      alert('Resource deleted successfully!')
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to delete resource')
    }
  }

  return (
    <div className="page-container">
      <Navbar />
      <div className="page-content">
        <h1>Resource Management</h1>

        {error && (
          <div className="error-message card" style={{ marginBottom: '1rem' }}>
            <strong>❌ Error:</strong> {error}
            <br />
            <small style={{ marginTop: '0.5rem', display: 'block' }}>
              Troubleshooting: Make sure you're logged in, backend is running, and both Name and Data fields are filled.
            </small>
          </div>
        )}

        {success && (
          <div className="success-message card" style={{ marginBottom: '1rem', background: '#d4edda', border: '1px solid #c3e6cb', color: '#155724' }}>
            <strong>✅ Success:</strong> {success}
          </div>
        )}

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Resources</h2>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="btn btn-primary"
            >
              {showCreateForm ? 'Cancel' : 'Create Resource'}
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreate} style={{ marginBottom: '2rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px' }}>
              <div className="input-group">
                <label htmlFor="name">Resource Name</label>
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
                <label htmlFor="data">Resource Data/Content</label>
                <textarea
                  id="data"
                  name="data"
                  value={formData.data}
                  onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                  rows="3"
                  placeholder="Enter resource content or data"
                  required
                />
              </div>
              <div className="input-group">
                <label htmlFor="label">Security Label</label>
                <select
                  id="label"
                  name="label"
                  value={formData.label}
                  onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                >
                  <option value="Public">Public</option>
                  <option value="Internal">Internal</option>
                  <option value="Confidential">Confidential</option>
                  <option value="Secret">Secret</option>
                </select>
                <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
                  Label determines MAC (Mandatory Access Control) level
                </small>
              </div>
              <div className="input-group">
                <label htmlFor="type">Type (Optional)</label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="document">Document</option>
                  <option value="file">File</option>
                  <option value="folder">Folder</option>
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="department">Department</label>
                <select
                  id="department"
                  name="department"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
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
              
              <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#fff3cd', borderRadius: '8px', border: '1px solid #ffc107' }}>
                <h4 style={{ marginTop: 0, marginBottom: '0.75rem' }}>⏰ Time-Based Access Control (RuBAC)</h4>
                <p style={{ fontSize: '0.875rem', color: '#856404', marginBottom: '1rem' }}>
                  Optional: Set time restrictions for this resource. Users can only access it during the specified hours.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr auto', gap: '1rem', alignItems: 'end' }}>
                  <div className="input-group">
                    <label htmlFor="accessTimeFrom">Access From</label>
                    <input
                      type="time"
                      id="accessTimeFrom"
                      name="accessTimeFrom"
                      value={formData.accessTimeFrom} // Ensure this holds the 24-hour value for the input
                      onChange={(e) => {
                        const time24 = e.target.value // HTML input type="time" gives 24-hour format (HH:MM)
                        const time12 = convert24To12Hour(time24) // Convert to 12-hour for the period state
                        setFormData({ 
                          ...formData, 
                          accessTimeFrom: time24, // Store the 24-hour time directly
                          accessTimeFromPeriod: time12.period // Update the period state
                        })
                      }}
                      placeholder="09:00"
                      step="60"
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="accessTimeFromPeriod" style={{ visibility: 'hidden' }}>Period</label>
                    <select
                      id="accessTimeFromPeriod"
                      value={formData.accessTimeFromPeriod}
                      onChange={(e) => setFormData({ ...formData, accessTimeFromPeriod: e.target.value })}
                      style={{ padding: '0.75rem', fontSize: '1rem' }}
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label htmlFor="accessTimeTo">Access To</label>
                    <input
                      type="time"
                      id="accessTimeTo"
                      name="accessTimeTo"
                      value={formData.accessTimeTo} // Ensure this holds the 24-hour value for the input
                      onChange={(e) => {
                        const time24 = e.target.value // HTML input type="time" gives 24-hour format (HH:MM)
                        const time12 = convert24To12Hour(time24) // Convert to 12-hour for the period state
                        setFormData({ 
                          ...formData, 
                          accessTimeTo: time24, // Store the 24-hour time directly
                          accessTimeToPeriod: time12.period // Update the period state
                        })
                      }}
                      placeholder="17:00"
                      step="60"
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="accessTimeToPeriod" style={{ visibility: 'hidden' }}>Period</label>
                    <select
                      id="accessTimeToPeriod"
                      value={formData.accessTimeToPeriod}
                      onChange={(e) => setFormData({ ...formData, accessTimeToPeriod: e.target.value })}
                      style={{ padding: '0.75rem', fontSize: '1rem' }}
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
                <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
                  💡 Select time and AM/PM period. Times will be converted to 24-hour format automatically.
                </small>
                <small style={{ color: '#856404', marginTop: '0.5rem', display: 'block' }}>
                  💡 Leave both empty for no time restrictions. Both must be set together.
                </small>
              </div>
              
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Resource'}
              </button>
            </form>
          )}

          {resources.length === 0 ? (
            <p style={{ color: '#666' }}>No resources yet. Create one to get started!</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Label</th>
                  <th>Type</th>
                  <th>Department</th>
                  <th>Time Restriction</th>
                  <th>Owner</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resources.map((resource) => {
                  const timeRule = resource.rules?.find(r => r.type === 'time' && r.active);
                  // Debug logging
                  if (resource.id === 5) {
                    console.log('Resource 5 rules:', resource.rules, 'timeRule:', timeRule);
                  }
                  return (
                    <tr key={resource.id}>
                      <td>{resource.id}</td>
                      <td>{resource.name}</td>
                      <td><span className="badge badge-info">{resource.label}</span></td>
                      <td><span className="badge badge-secondary">{resource.attributes?.type || 'N/A'}</span></td>
                      <td><span className="badge badge-primary">{resource.attributes?.department || 'N/A'}</span></td>
                      <td>
                        {timeRule ? (
                          <span className="badge badge-warning" style={{ background: '#ffc107', color: '#000' }}>
                            ⏰ {timeRule.expression?.from || 'N/A'} - {timeRule.expression?.to || 'N/A'}
                          </span>
                        ) : (
                          <span style={{ color: '#666', fontSize: '0.875rem' }}>24/7</span>
                        )}
                      </td>
                      <td>{resource.owner?.username || (resource.ownerId === user?.id ? 'You' : resource.ownerId)}</td>
                      <td>
                        <button
                          onClick={() => handleView(resource.id)}
                          className="btn btn-secondary"
                          style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                        >
                          View
                        </button>
                        {resource.ownerId === user?.id && (
                          <>
                            <button
                              onClick={() => handleViewPermissions(resource.id)}
                              className="btn btn-success"
                              style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                            >
                              Permissions
                            </button>
                            <button
                              onClick={() => handleDelete(resource.id)}
                              className="btn btn-danger"
                              style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {selectedResource && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2>Resource Details</h2>
              {selectedResource.ownerId === user?.id && (
                <button
                  onClick={() => setShowTimeEditForm(!showTimeEditForm)}
                  className="btn btn-primary"
                  style={{ padding: '0.5rem 1rem' }}
                >
                  {showTimeEditForm ? 'Cancel Edit' : 'Edit Time Restrictions'}
                </button>
              )}
            </div>
            <div style={{ marginTop: '1rem' }}>
              <p><strong>ID:</strong> {selectedResource.id}</p>
              <p><strong>Name:</strong> {selectedResource.name}</p>
              <p><strong>Data:</strong> {selectedResource.data || 'N/A'}</p>
              <p><strong>Label:</strong> <span className="badge badge-info">{selectedResource.label}</span></p>
              <p><strong>Type:</strong> <span className="badge badge-secondary">{selectedResource.attributes?.type || 'N/A'}</span></p>
              <p><strong>Department:</strong> <span className="badge badge-primary">{selectedResource.attributes?.department || 'N/A'}</span></p>
              <p><strong>Owner ID:</strong> {selectedResource.ownerId}</p>
              {selectedResource.attributes && (
                <p><strong>Attributes:</strong> {JSON.stringify(selectedResource.attributes)}</p>
              )}
              
              {/* Time Restrictions Section */}
              <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#e7f3ff', borderRadius: '8px' }}>
                <h4 style={{ marginTop: 0 }}>⏰ Time-Based Access Rules (RuBAC)</h4>
                
                {showTimeEditForm && selectedResource.ownerId === user?.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); handleUpdateTimeRestrictions(selectedResource.id) }} style={{ marginTop: '1rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr auto', gap: '1rem', marginBottom: '1rem', alignItems: 'end' }}>
                      <div className="input-group">
                        <label htmlFor="editAccessTimeFrom">Access From</label>
                        <input
                          type="time"
                          id="editAccessTimeFrom"
                          value={timeEditForm.accessTimeFrom} // This will be 24-hour string
                          onChange={(e) => {
                            const time24Value = e.target.value // HTML input type="time" provides 24-hour value
                            const { period } = convert24To12Hour(time24Value)
                            setTimeEditForm({ 
                              ...timeEditForm, 
                              accessTimeFrom: time24Value, // Store 24-hour value
                              accessTimeFromPeriod: period // Update period based on 24-hour value
                            })
                          }}
                          required
                          step="60"
                        />
                      </div>
                      <div className="input-group">
                        <label htmlFor="editAccessTimeFromPeriod" style={{ visibility: 'hidden' }}>Period</label>
                        <select
                          id="editAccessTimeFromPeriod"
                          value={timeEditForm.accessTimeFromPeriod}
                          onChange={(e) => setTimeEditForm({ ...timeEditForm, accessTimeFromPeriod: e.target.value })}
                          style={{ padding: '0.75rem', fontSize: '1rem' }}
                        >
                          <option value="AM">AM</option>
                          <option value="PM">PM</option>
                        </select>
                      </div>
                      <div className="input-group">
                        <label htmlFor="editAccessTimeTo">Access To</label>
                        <input
                          type="time"
                          id="editAccessTimeTo"
                          value={timeEditForm.accessTimeTo} // This will be 24-hour string
                          onChange={(e) => {
                            const time24Value = e.target.value // HTML input type="time" provides 24-hour value
                            const { period } = convert24To12Hour(time24Value)
                            setTimeEditForm({ 
                              ...timeEditForm, 
                              accessTimeTo: time24Value, // Store 24-hour value
                              accessTimeToPeriod: period // Update period based on 24-hour value
                            })
                          }}
                          required
                          step="60"
                        />
                      </div>
                      <div className="input-group">
                        <label htmlFor="editAccessTimeToPeriod" style={{ visibility: 'hidden' }}>Period</label>
                        <select
                          id="editAccessTimeToPeriod"
                          value={timeEditForm.accessTimeToPeriod}
                          onChange={(e) => setTimeEditForm({ ...timeEditForm, accessTimeToPeriod: e.target.value })}
                          style={{ padding: '0.75rem', fontSize: '1rem' }}
                        >
                          <option value="AM">AM</option>
                          <option value="PM">PM</option>
                        </select>
                      </div>
                    </div>
                    <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
                      💡 Select time and AM/PM period. Times will be converted to 24-hour format automatically.
                    </small>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? 'Updating...' : 'Update Time Restrictions'}
                      </button>
                      {selectedResource.rules?.some(r => r.type === 'time' && r.active) && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTimeRestrictions(selectedResource.id)}
                          className="btn btn-danger"
                          disabled={loading}
                        >
                          Remove Restrictions
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowTimeEditForm(false)}
                        className="btn btn-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                    <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
                      💡 Set both times to restrict access. Leave empty and click "Remove Restrictions" to allow 24/7 access.
                    </small>
                  </form>
                ) : (
                  <>
                    {selectedResource.rules && selectedResource.rules.length > 0 && selectedResource.rules.some(r => r.type === 'time' && r.active) ? (
                      selectedResource.rules
                        .filter(rule => rule.type === 'time' && rule.active)
                        .map((rule, idx) => (
                          <div key={idx} style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'white', borderRadius: '4px' }}>
                            <p style={{ margin: 0 }}>
                              <strong>Access Time:</strong> {rule.expression?.from || 'N/A'} - {rule.expression?.to || 'N/A'}
                            </p>
                            <small style={{ color: '#666' }}>
                              Users can only access this resource between these hours
                            </small>
                          </div>
                        ))
                    ) : (
                      <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'white', borderRadius: '4px' }}>
                        <small style={{ color: '#666' }}>⏰ No time restrictions - accessible 24/7</small>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            <button
              onClick={() => {
                setSelectedResource(null)
                setShowTimeEditForm(false)
              }}
              className="btn btn-secondary"
              style={{ marginTop: '1rem' }}
            >
              Close
            </button>
          </div>
        )}

        {showPermissions !== null && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2>Manage Permissions (DAC)</h2>
              <button
                onClick={() => {
                  setShowPermissions(null)
                  setShowGrantForm(false)
                }}
                className="btn btn-secondary"
              >
                Close
              </button>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <h3>Grant Permission to User</h3>
              {!showGrantForm ? (
                <button
                  onClick={() => setShowGrantForm(true)}
                  className="btn btn-primary"
                >
                  + Grant Permission
                </button>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); handleGrantPermission(showPermissions) }} style={{ padding: '1rem', background: '#f8f9fa', borderRadius: '8px' }}>
                  <div className="input-group">
                    <label htmlFor="grantUserId">Select User</label>
                    <select
                      id="grantUserId"
                      value={grantForm.userId}
                      onChange={(e) => setGrantForm({ ...grantForm, userId: e.target.value })}
                      required
                      style={{ width: '100%', padding: '0.75rem' }}
                    >
                      <option value="">-- Select a user --</option>
                      {users
                        .filter(u => u.id !== user?.id) // Don't show yourself
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.username} ({u.email})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label htmlFor="grantActions">Actions (comma-separated)</label>
                    <input
                      type="text"
                      id="grantActions"
                      value={grantForm.actions}
                      onChange={(e) => setGrantForm({ ...grantForm, actions: e.target.value })}
                      placeholder="read,write,delete"
                      required
                    />
                    <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
                      Available actions: read, write, delete, execute (comma-separated)
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="submit" className="btn btn-primary">
                      Grant Permission
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowGrantForm(false)
                        setGrantForm({ userId: '', actions: 'read' })
                      }}
                      className="btn btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div>
              <h3>Current Permissions</h3>
              {permissions.length === 0 ? (
                <p style={{ color: '#666' }}>No permissions granted yet. Grant a permission above.</p>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Actions</th>
                      <th>Granted At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {permissions.map((perm) => (
                      <tr key={perm.id}>
                        <td>{perm.grantee.username}</td>
                        <td>{perm.grantee.email}</td>
                        <td>
                          {perm.actions.split(',').map((action, idx) => (
                            <span key={idx} className="badge badge-info" style={{ marginRight: '0.25rem' }}>
                              {action.trim()}
                            </span>
                          ))}
                        </td>
                        <td>{new Date(perm.grantedAt).toLocaleString()}</td>
                        <td>
                          <button
                            onClick={() => handleRevokePermission(showPermissions, perm.id)}
                            className="btn btn-danger"
                            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                          >
                            Revoke
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#e7f3ff', borderRadius: '8px' }}>
              <h4>💡 How DAC (Discretionary Access Control) Works:</h4>
              <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                <li>As the resource owner, you can grant permissions to other users</li>
                <li>Users with permissions can access the resource even if their label is lower (DAC overrides MAC)</li>
                <li>You can revoke permissions at any time</li>
                <li>Test this in the Access Test page to see how DAC works!</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Resources


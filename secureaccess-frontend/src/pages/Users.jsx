import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { userAPI, adminAPI } from '../services/api'
import Navbar from '../components/Navbar'
import './Page.css'

const Users = () => {
  const { isAdmin } = useAuth()
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [labelForm, setLabelForm] = useState({ userId: '', label: 'Public' })
  const [roleForm, setRoleForm] = useState({ userId: '', roleId: '' })

  useEffect(() => {
    if (isAdmin()) {
      loadData()
    }
  }, [isAdmin])

  const loadData = async () => {
    try {
      const [usersResponse, rolesResponse] = await Promise.all([
        userAPI.listUsers(),
        adminAPI.listRoles()
      ])
      setUsers(usersResponse.data)
      setRoles(rolesResponse.data)
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  const handleLabelSubmit = async (e) => {
    e.preventDefault()
    try {
      await adminAPI.updateLabel(labelForm.userId, labelForm.label)
      setError('')
      alert('Label updated successfully!')
      loadData()
      setLabelForm({ userId: '', label: 'Public' })
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to update label')
    }
  }

  const handleRoleSubmit = async (e) => {
    e.preventDefault()
    if (!roleForm.userId || !roleForm.roleId) {
      setError('Please select both user and role')
      return
    }
    try {
      await userAPI.assignRole(roleForm.userId, roleForm.roleId)
      setError('')
      alert('Role assigned successfully!')
      loadData()
      setRoleForm({ userId: '', roleId: '' })
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to assign role')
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
        <h1>User Management</h1>

        {error && <div className="error-message card">{error}</div>}

        <div className="card">
          <h2>All Users</h2>
          {loading ? (
            <p>Loading users...</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Label</th>
                  <th>Email Verified</th>
                  <th>Roles</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>{user.username}</td>
                    <td>{user.email}</td>
                    <td><span className="badge badge-info">{user.label}</span></td>
                    <td>
                      {user.emailVerified ? (
                        <span className="badge badge-success">Yes</span>
                      ) : (
                        <span className="badge badge-warning">No</span>
                      )}
                    </td>
                    <td>
                      {user.roles?.map((r, idx) => (
                        <span key={idx} className="badge badge-success" style={{ marginRight: '0.25rem' }}>
                          {r.role?.name}
                        </span>
                      ))}
                    </td>
                    <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2>Update User Label</h2>
          <form onSubmit={handleLabelSubmit}>
            <div className="input-group">
              <label htmlFor="labelUserId">User</label>
              <select
                id="labelUserId"
                name="userId"
                value={labelForm.userId}
                onChange={(e) => setLabelForm({ ...labelForm, userId: e.target.value })}
                required
              >
                <option value="">Select a user</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.username} ({user.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label htmlFor="label">New Label</label>
              <select
                id="label"
                name="label"
                value={labelForm.label}
                onChange={(e) => setLabelForm({ ...labelForm, label: e.target.value })}
                required
              >
                <option value="Public">Public</option>
                <option value="Private">Private</option>
                <option value="Confidential">Confidential</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Update Label</button>
          </form>
        </div>

        <div className="card">
          <h2>Assign Role to User</h2>
          <form onSubmit={handleRoleSubmit}>
            <div className="input-group">
              <label htmlFor="roleUserId">User</label>
              <select
                id="roleUserId"
                name="userId"
                value={roleForm.userId}
                onChange={(e) => setRoleForm({ ...roleForm, userId: e.target.value })}
                required
              >
                <option value="">Select a user</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.username} ({user.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label htmlFor="roleId">Role</label>
              <select
                id="roleId"
                name="roleId"
                value={roleForm.roleId}
                onChange={(e) => setRoleForm({ ...roleForm, roleId: e.target.value })}
                required
              >
                <option value="">Select a role</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name} {role.description ? `- ${role.description}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Assign Role</button>
          </form>
        </div>

        <div className="card">
          <h2>Available Roles</h2>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Description</th>
                <th>Users</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr key={role.id}>
                  <td>{role.id}</td>
                  <td>{role.name}</td>
                  <td>{role.description || '-'}</td>
                  <td>{role.users?.length || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Users


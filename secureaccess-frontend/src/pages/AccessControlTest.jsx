import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { accessTestAPI } from '../services/api'
import Navbar from '../components/Navbar'
import './Page.css'

const AccessControlTest = () => {
  const { user } = useAuth()
  const [resources, setResources] = useState([])
  const [selectedResource, setSelectedResource] = useState(null)
  const [testResult, setTestResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [action, setAction] = useState('read')
  const [constraints, setConstraints] = useState('{}')

  useEffect(() => {
    loadResources()
  }, [])

  const loadResources = async () => {
    try {
      const response = await accessTestAPI.listResources()
      setResources(response.data)
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to load resources')
    }
  }

  const handleTest = async () => {
    if (!selectedResource) {
      setError('Please select a resource')
      return
    }

    setLoading(true)
    setError('')
    setTestResult(null)

    try {
      let parsedConstraints = {}
      if (constraints.trim() !== '' && constraints.trim() !== '{}') {
        try {
          parsedConstraints = JSON.parse(constraints)
        } catch (e) {
          setError('Invalid JSON in constraints field')
          setLoading(false)
          return
        }
      }

      console.log('Testing access with:', {
        resourceId: selectedResource,
        action,
        constraints: parsedConstraints
      })

      const response = await accessTestAPI.testAccess({
        resourceId: selectedResource,
        action,
        constraints: parsedConstraints
      })
      
      console.log('Test result:', response.data)
      setTestResult(response.data)
    } catch (error) {
      console.error('Error testing access:', error)
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      })
      
      let errorMessage = 'Failed to test access'
      if (error.response) {
        errorMessage = error.response.data?.error || error.response.statusText || errorMessage
        if (error.response.status === 401) {
          errorMessage = 'You are not logged in. Please login and try again.'
        } else if (error.response.status === 404) {
          errorMessage = 'Resource not found. Please select a valid resource.'
        } else if (error.response.status === 500) {
          errorMessage = 'Server error. Check if backend is running and database is connected.'
        }
      } else if (error.request) {
        errorMessage = 'Cannot connect to server. Make sure backend is running on http://localhost:5000'
      } else {
        errorMessage = error.message || errorMessage
      }
      
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const PolicyCard = ({ name, policy, description }) => {
    const passed = policy?.passed || false
    return (
      <div className="card" style={{ marginBottom: '1rem', border: `2px solid ${passed ? '#28a745' : '#dc3545'}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h3 style={{ margin: 0, color: '#333' }}>
            {name} {passed ? '✅' : '❌'}
          </h3>
          <span className={`badge ${passed ? 'badge-success' : 'badge-danger'}`}>
            {passed ? 'PASSED' : 'FAILED'}
          </span>
        </div>
        <p style={{ color: '#666', marginBottom: '0.5rem' }}>{description}</p>
        
        {/* Special display for DAC */}
        {name === 'DAC (Discretionary Access Control)' && (
          <div style={{ marginBottom: '1rem', padding: '1rem', background: passed ? '#d4edda' : '#f8d7da', borderRadius: '6px' }}>
            <p><strong>Is Owner:</strong> {policy?.isOwner ? '✅ Yes' : '❌ No'}</p>
            <p><strong>Has Any Permission:</strong> {policy?.hasPermission ? '✅ Yes' : '❌ No'}</p>
            <p><strong>Required Action:</strong> <span className="badge badge-info">{policy?.requiredAction}</span></p>
            <p><strong>Action Allowed:</strong> {policy?.actionAllowed ? '✅ Yes' : '❌ No'}</p>
            
            {policy?.userPermissions && policy.userPermissions.length > 0 ? (
              <div style={{ marginTop: '1rem' }}>
                <strong>Your Permissions:</strong>
                <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                  {policy.userPermissions.map((perm, idx) => (
                    <li key={idx}>
                      Actions: {perm.actionsList.map(a => <span key={a} className="badge badge-success" style={{ marginRight: '0.25rem' }}>{a}</span>)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p style={{ marginTop: '0.5rem', color: '#856404' }}>
                ⚠️ No permissions found. Ask the resource owner to grant you permission.
              </p>
            )}
            
            {!passed && !policy?.isOwner && (
              <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#fff3cd', borderRadius: '6px' }}>
                <strong>Why DAC Failed:</strong>
                <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                  {!policy?.hasPermission && <li>You don't have any permissions granted for this resource</li>}
                  {policy?.hasPermission && !policy?.actionAllowed && (
                    <li>You have permissions, but not for the action "{policy?.requiredAction}". 
                    Your permissions: {policy?.userPermissions?.map(p => p.actions).join(', ')}</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}
        
        <div style={{ background: '#f8f9fa', padding: '0.75rem', borderRadius: '6px', fontSize: '0.875rem' }}>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
            {JSON.stringify(policy, null, 2)}
          </pre>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <Navbar />
      <div className="page-content">
        <h1>Access Control Test (MAC, DAC, RBAC, RuBAC, ABAC)</h1>

        <div className="card" style={{ marginBottom: '2rem' }}>
          <h2>Your Current Profile</h2>
          <div style={{ marginTop: '1rem' }}>
            <p><strong>Username:</strong> {user?.username}</p>
            <p><strong>Label:</strong> <span className="badge badge-info">{user?.label}</span></p>
            <p><strong>Roles:</strong> {
              user?.roles?.length > 0 
                ? user.roles.map((r, idx) => (
                    <span key={idx} className="badge badge-success" style={{ marginLeft: '0.5rem' }}>
                      {r.role?.name}
                    </span>
                  ))
                : 'None'
            }</p>
            <p><strong>Attributes:</strong> {user?.attributes ? JSON.stringify(user.attributes) : 'None'}</p>
          </div>
        </div>

        <div className="card" style={{ marginBottom: '2rem' }}>
          <h2>Test Access Control</h2>
          
          <form onSubmit={(e) => {
            e.preventDefault()
            handleTest()
          }}>
          <div className="input-group">
            <label htmlFor="resource">Select Resource</label>
            <select
              id="resource"
              value={selectedResource || ''}
              onChange={(e) => setSelectedResource(e.target.value)}
              style={{ width: '100%', padding: '0.75rem' }}
            >
              <option value="">-- Select a resource --</option>
              {resources.map((resource) => (
                <option key={resource.id} value={resource.id}>
                  {resource.name} (Label: {resource.label}, Owner: {resource.owner?.username})
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="action">Action</label>
            <select
              id="action"
              value={action}
              onChange={(e) => setAction(e.target.value)}
              style={{ width: '100%', padding: '0.75rem' }}
            >
              <option value="read">Read</option>
              <option value="write">Write</option>
              <option value="delete">Delete</option>
              <option value="execute">Execute</option>
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="constraints">ABAC Constraints (JSON, optional)</label>
            <textarea
              id="constraints"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder='{"department": "IT", "clearance": "high"}'
              rows="3"
            />
            <small style={{ color: '#666', marginTop: '0.5rem', display: 'block' }}>
              Enter JSON object for attribute-based access control constraints. Leave empty or {} for no constraints.
            </small>
          </div>

          {error && (
            <div className="error-message" style={{ marginBottom: '1rem', padding: '1rem', background: '#f8d7da', border: '1px solid #f5c6cb', borderRadius: '8px', color: '#721c24' }}>
              <strong>❌ Error:</strong> {error}
              <br />
              <small style={{ marginTop: '0.5rem', display: 'block' }}>
                Check browser console (F12) for more details
              </small>
            </div>
          )}

          <button
            onClick={(e) => {
              e.preventDefault()
              console.log('Button clicked, selectedResource:', selectedResource)
              handleTest()
            }}
            className="btn btn-primary"
            disabled={loading || !selectedResource}
            style={{ width: '100%', fontSize: '1.1rem', padding: '1rem' }}
          >
            {loading ? 'Testing...' : 'Test Access Control'}
          </button>
          
          {!selectedResource && (
            <p style={{ color: '#856404', marginTop: '0.5rem', fontSize: '0.875rem' }}>
              ⚠️ Please select a resource first
            </p>
          )}
          </form>
        </div>

        {testResult && (
          <div>
            <div className="card" style={{ 
              marginBottom: '2rem', 
              border: `3px solid ${testResult.authorized ? '#28a745' : '#dc3545'}`,
              background: testResult.authorized ? '#d4edda' : '#f8d7da'
            }}>
              <h2 style={{ marginBottom: '1rem' }}>
                Test Result: {testResult.authorized ? '✅ ACCESS GRANTED' : '❌ ACCESS DENIED'}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <strong>Resource:</strong> {testResult.resource.name} (Label: {testResult.resource.label})
                </div>
                <div>
                  <strong>Action:</strong> {action}
                </div>
              </div>
            </div>

            <h2 style={{ color: 'white', marginBottom: '1rem' }}>Policy Results</h2>

            <PolicyCard
              name="MAC (Mandatory Access Control)"
              policy={testResult.policies.MAC}
              description={testResult.policies.MAC.description}
            />

            <PolicyCard
              name="DAC (Discretionary Access Control)"
              policy={testResult.policies.DAC}
              description={testResult.policies.DAC.description}
            />

            <PolicyCard
              name="RBAC (Role-Based Access Control)"
              policy={testResult.policies.RBAC}
              description={testResult.policies.RBAC.description}
            />

            <PolicyCard
              name="RuBAC (Rule-Based Access Control)"
              policy={testResult.policies.RuBAC}
              description={testResult.policies.RuBAC.description}
            />

            <PolicyCard
              name="ABAC (Attribute-Based Access Control)"
              policy={testResult.policies.ABAC}
              description={testResult.policies.ABAC.description}
            />

            <div className="card" style={{ marginTop: '2rem' }}>
              <h3>Detailed Information</h3>
              <pre style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px', overflow: 'auto' }}>
                {JSON.stringify(testResult, null, 2)}
              </pre>
            </div>
          </div>
        )}

        {resources.length === 0 && (
          <div className="card">
            <p style={{ color: '#666' }}>
              No resources available. Create resources first to test access control.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default AccessControlTest


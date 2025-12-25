import axios from 'axios'

// Use relative URL to go through Vite proxy, or absolute if VITE_API_URL is set
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (refreshToken) {
          // Use the api instance to ensure baseURL is applied
          const response = await api.post('/auth/refresh', {
            token: refreshToken
          })
          const { access } = response.data
          localStorage.setItem('accessToken', access)
          originalRequest.headers.Authorization = `Bearer ${access}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  }
)

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: (token) => api.post('/auth/logout', { token }),
  changePassword: (data) => api.post('/auth/change-password', data),
  verifyEmail: (token) => api.get(`/auth/verify-email?token=${token}`),
  resendVerification: (email) => api.post('/auth/resend-verification', { email })
}

export const userAPI = {
  getMe: () => api.get('/users/me'),
  listUsers: () => api.get('/users'),
  listUsersForPermissions: () => api.get('/users/list'),
  assignRole: (userId, roleId) => api.post(`/users/${userId}/roles`, { roleId })
}

export const resourceAPI = {
  create: (data) => api.post('/resources', data),
  get: (id) => api.get(`/resources/${id}`),
  update: (id, data) => api.put(`/resources/${id}`, data),
  delete: (id) => api.delete(`/resources/${id}`),
  addPermission: (id, data) => api.post(`/resources/${id}/permissions`, data),
  getPermissions: (id) => api.get(`/resources/${id}/permissions`),
  deletePermission: (resourceId, permissionId) => api.delete(`/resources/${resourceId}/permissions/${permissionId}`)
}

export const deviceAPI = {
  register: (data) => api.post('/devices/register', data),
  verify: (id, data) => api.post(`/devices/${id}/verify`, data),
  getLogs: (id) => api.get(`/devices/${id}/logs`)
}

export const adminAPI = {
  getLogs: (limit = 100) => api.get(`/admin/logs?limit=${limit}`),
  updateLabel: (userId, label) => api.post('/admin/labels', { userId, label }),
  createRule: (data) => api.post('/admin/rules', data),
  createRole: (data) => api.post('/admin/roles', data),
  listRoles: () => api.get('/admin/roles')
}

export const accessTestAPI = {
  testAccess: (data) => api.post('/access-test/test', data),
  listResources: () => api.get('/access-test/resources')
}

export default api


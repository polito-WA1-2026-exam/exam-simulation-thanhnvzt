const API_BASE_URL = 'http://localhost:3001/api'

export class ApiError extends Error {
  constructor(status, body) {
    super(body.message || 'API request failed.')
    this.name = 'ApiError'
    this.status = status
    this.error = body.error || 'API_ERROR'
    this.details = body.details || {}
  }
}

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new ApiError(response.status, body)
  }

  if (response.status === 204) return null
  return response.json()
}

export function listCourses() {
  return apiFetch('/courses')
}

export function login(username, password) {
  return apiFetch('/sessions', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function getCurrentUser() {
  return apiFetch('/sessions/current')
}

export function logout() {
  return apiFetch('/sessions/current', { method: 'DELETE' })
}

export function getStudyPlan() {
  return apiFetch('/study-plan')
}

export function saveStudyPlan(planType, courseCodes) {
  return apiFetch('/study-plan', {
    method: 'PUT',
    body: JSON.stringify({ planType, courseCodes }),
  })
}

export function deleteStudyPlan() {
  return apiFetch('/study-plan', { method: 'DELETE' })
}

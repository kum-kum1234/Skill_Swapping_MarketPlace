import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchCourses(token, params = {}) {
  const searchParams = new URLSearchParams()
  if (params.search) searchParams.set('search', params.search)
  if (params.category) searchParams.set('category', params.category)
  if (params.level) searchParams.set('level', params.level)
  if (params.rating) searchParams.set('rating', params.rating)
  if (params.duration) searchParams.set('duration', params.duration)
  if (params.price) searchParams.set('price', params.price)
  if (params.language) searchParams.set('language', params.language)
  if (params.sortBy) searchParams.set('sortBy', params.sortBy)
  const query = searchParams.toString()
  return apiRequest(`/courses${query ? `?${query}` : ''}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchMyCourses(token) {
  return apiRequest('/courses/me', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function createCourse(token, payload) {
  return apiRequest('/courses', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

export function getCourse(token, courseId) {
  return apiRequest(`/courses/${courseId}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchContinueLearning(token) {
  return apiRequest('/courses/continue', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchUpcomingSession(token) {
  return apiRequest('/sessions/upcoming', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchDemoCourse(token) {
  return apiRequest('/courses/demo', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

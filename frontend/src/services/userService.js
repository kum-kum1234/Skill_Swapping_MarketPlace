import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function updateProfile(token, payload) {
  return apiRequest('/user/profile', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

export function fetchUserStats(token) {
  return apiRequest('/user/stats', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function searchUsers(token, params = {}) {
  const searchParams = new URLSearchParams()
  if (params.query) searchParams.set('query', params.query)
  if (params.skill) searchParams.set('skill', params.skill)
  if (params.category) searchParams.set('category', params.category)
  const query = searchParams.toString()
  return apiRequest(`/user/search${query ? `?${query}` : ''}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchUserProfile(token, userId) {
  return apiRequest(`/user/${userId}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchLearnerStats(token) {
  return apiRequest('/dashboard', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchMySkills(token, type) {
  const query = type ? `?type=${type}` : ''
  return apiRequest(`/skills/user/my${query}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function addSkill(token, payload) {
  return apiRequest('/skills/add', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

export function deleteSkill(token, skillId) {
  return apiRequest(`/skills/${skillId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
}

export function fetchSkillById(token, skillId) {
  return apiRequest(`/skills/${skillId}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function exploreSkills(token, params = {}) {
  const searchParams = new URLSearchParams()
  if (params.category) searchParams.set('category', params.category)
  if (params.search) searchParams.set('search', params.search)
  const query = searchParams.toString()
  return apiRequest(`/skills/explore${query ? `?${query}` : ''}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

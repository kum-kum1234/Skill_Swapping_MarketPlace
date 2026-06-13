import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchFeed(token) {
  return apiRequest('/feed', {
    method: 'GET',
    headers: token ? authHeaders(token) : { 'Content-Type': 'application/json' },
  })
}

export function fetchRecommendations(token) {
  return apiRequest('/feed/recommendations', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

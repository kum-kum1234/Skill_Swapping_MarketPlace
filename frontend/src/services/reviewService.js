import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchMyReviews(token, type = 'received') {
  return apiRequest(`/review/user?type=${type}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function createReview(token, payload) {
  return apiRequest('/review', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

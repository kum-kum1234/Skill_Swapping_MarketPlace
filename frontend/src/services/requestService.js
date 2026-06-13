import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchRequests(token, params = {}) {
  const searchParams = new URLSearchParams()
  if (params.status) searchParams.set('status', params.status)
  const query = searchParams.toString()
  return apiRequest(`/request${query ? `?${query}` : ''}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchRequestById(token, id) {
  return apiRequest(`/request/${id}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchRequestNotifications(token) {
  return apiRequest('/request/notifications', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function sendRequest(token, payload) {
  return apiRequest('/request', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

export function approveRequest(token, id, payload = {}) {
  return apiRequest(`/request/approve/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

export function rejectRequest(token, id, reason) {
  return apiRequest(`/request/reject/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ reason }),
  })
}

export function completeRequest(token, id) {
  return apiRequest(`/request/complete/${id}`, {
    method: 'PUT',
    headers: authHeaders(token),
  })
}

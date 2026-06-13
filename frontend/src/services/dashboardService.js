import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchDashboard(token) {
  return apiRequest('/dashboard', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchCertificates(token) {
  return apiRequest('/dashboard/certificates', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function updateAvailability(token, availabilitySchedule) {
  return apiRequest('/user/availability', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ availabilitySchedule }),
  })
}

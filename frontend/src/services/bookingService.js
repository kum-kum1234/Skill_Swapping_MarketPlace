import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchPaymentConfig(token) {
  return apiRequest('/bookings/config', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchMyBookings(token, role) {
  const query = role ? `?role=${role}` : ''
  return apiRequest(`/bookings${query}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function bookPaidSession(token, payload) {
  return apiRequest('/bookings', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

export function createPaymentOrder(token, bookingId) {
  return apiRequest(`/bookings/${bookingId}/create-order`, {
    method: 'POST',
    headers: authHeaders(token),
  })
}

export function verifyPayment(token, bookingId, payload) {
  return apiRequest(`/bookings/${bookingId}/verify-payment`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

export function completePaidBooking(token, bookingId) {
  return apiRequest(`/bookings/${bookingId}/complete`, {
    method: 'PUT',
    headers: authHeaders(token),
  })
}

export function completeCourseModule(token, bookingId, moduleIndex) {
  return apiRequest(`/bookings/${bookingId}/modules/${moduleIndex}/complete`, {
    method: 'POST',
    headers: authHeaders(token),
  })
}

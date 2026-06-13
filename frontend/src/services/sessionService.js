import { apiRequest } from '../api/client'

function jsonHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

function fileHeaders(token) {
  return { Authorization: `Bearer ${token}` }
}

export function scheduleRequestSession(token, id, scheduledAt) {
  return apiRequest(`/request/schedule/${id}`, {
    method: 'PUT',
    headers: jsonHeaders(token),
    body: JSON.stringify({ scheduledAt }),
  })
}

export function setRequestRecordingMode(token, id) {
  return apiRequest(`/request/recording-mode/${id}`, {
    method: 'PUT',
    headers: jsonHeaders(token),
  })
}

export function uploadRequestRecording(token, id, formData) {
  return apiRequest(`/request/recording/${id}`, {
    method: 'POST',
    headers: fileHeaders(token),
    body: formData,
  })
}

export function scheduleBookingSession(token, id, scheduledAt) {
  return apiRequest(`/bookings/${id}/schedule`, {
    method: 'PUT',
    headers: jsonHeaders(token),
    body: JSON.stringify({ scheduledAt }),
  })
}

export function setBookingRecordingMode(token, id) {
  return apiRequest(`/bookings/${id}/recording-mode`, {
    method: 'PUT',
    headers: jsonHeaders(token),
  })
}

export function uploadBookingRecording(token, id, formData) {
  return apiRequest(`/bookings/${id}/recording`, {
    method: 'POST',
    headers: fileHeaders(token),
    body: formData,
  })
}

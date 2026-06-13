import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchContacts(token) {
  return apiRequest('/messages/contacts', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchConversation(token, partnerId) {
  return apiRequest(`/messages/${partnerId}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function sendMessage(token, payload) {
  return apiRequest('/messages', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  })
}

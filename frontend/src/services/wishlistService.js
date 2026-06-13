import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchWishlist(token) {
  return apiRequest('/wishlist', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function addToWishlist(token, skillId) {
  return apiRequest('/wishlist', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ skillId }),
  })
}

export function removeFromWishlist(token, skillId) {
  return apiRequest(`/wishlist/${skillId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
}

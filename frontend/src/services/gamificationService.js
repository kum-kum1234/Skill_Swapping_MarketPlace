import { apiRequest } from '../api/client'

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export function fetchAchievements(token) {
  return apiRequest('/gamification/achievements', {
    method: 'GET',
    headers: authHeaders(token),
  })
}

export function fetchLeaderboard(token, type = 'xp') {
  return apiRequest(`/gamification/leaderboard?type=${type}`, {
    method: 'GET',
    headers: authHeaders(token),
  })
}

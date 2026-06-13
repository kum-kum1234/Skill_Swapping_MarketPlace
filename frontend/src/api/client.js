import { API_BASE_URL } from '../constants/appConstants'

export async function apiRequest(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch (err) {
    const hint =
      'Cannot reach API. Start the backend (folder `backend`) and ensure ' +
      `VITE_API_BASE_URL matches its port (currently ${API_BASE_URL}).`
    throw new Error(err?.message === 'Failed to fetch' ? hint : err?.message || hint)
  }

  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    throw new Error(data?.message || `Request failed with status ${response.status}`)
  }

  return data
}

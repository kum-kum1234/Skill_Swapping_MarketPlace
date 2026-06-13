export const APP_NAME = 'Skill Swap Marketplace'
// Dev: `/api` is proxied by Vite to http://127.0.0.1:3002 (see vite.config.js).
// Prod: set VITE_API_BASE_URL to your deployed API, e.g. https://api.example.com/api
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/api'

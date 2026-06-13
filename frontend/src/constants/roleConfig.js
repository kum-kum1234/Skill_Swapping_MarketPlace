import { USER_CATEGORIES } from './skillOptions'

/** Dashboard tabs visible per user category */
export const ROLE_TABS = {
  1: [
    { id: 'overview', label: 'Overview', icon: '◉' },
    { id: 'skills', label: 'My Skills', icon: '✦' },
    { id: 'explore', label: 'Explore', icon: '⌕' },
    { id: 'requests', label: 'Swap Requests', icon: '⇄' },
    { id: 'paid', label: 'Paid Sessions', icon: '₹' },
    { id: 'messages', label: 'Messages', icon: '✉' },
    { id: 'reviews', label: 'Reviews', icon: '★' },
    { id: 'progress', label: 'Progress & XP', icon: '▲' },
  ],
  2: [
    { id: 'overview', label: 'Overview', icon: '◉' },
    { id: 'courses', label: 'My Courses', icon: '📚' },
    { id: 'explore', label: 'Marketplace', icon: '⌕' },
    { id: 'paid', label: 'Students & Sessions', icon: '₹' },
    { id: 'messages', label: 'Messages', icon: '✉' },
    { id: 'reviews', label: 'Reviews', icon: '★' },
    { id: 'progress', label: 'Analytics', icon: '▲' },
  ],
  3: [
    { id: 'overview', label: 'Overview', icon: '◉' },
    { id: 'explore', label: 'Explore Skills', icon: '⌕' },
    { id: 'learning', label: 'My Learning', icon: '📚' },
    { id: 'messages', label: 'Messages', icon: '✉' },
    { id: 'reviews', label: 'Reviews', icon: '★' },
    { id: 'certificates', label: 'Certificates', icon: '🎓' },
    { id: 'progress', label: 'Progress & XP', icon: '▲' },
  ],
}

export function tabsForUser(category) {
  return ROLE_TABS[category] || ROLE_TABS[3]
}

export function roleLabel(category) {
  return USER_CATEGORIES[category] || 'Learner'
}

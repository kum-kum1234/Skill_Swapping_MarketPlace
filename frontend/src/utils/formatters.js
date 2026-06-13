export function formatRelativeTime(dateInput) {
  if (!dateInput) return ''
  const then = new Date(dateInput).getTime()
  if (Number.isNaN(then)) return ''
  const diffMs = Date.now() - then
  const days = Math.floor(diffMs / 86400000)
  if (days <= 0) return 'Today'
  if (days === 1) return '1 day ago'
  if (days < 7) return `${days} days ago`
  const weeks = Math.floor(days / 7)
  if (weeks === 1) return '1 week ago'
  if (weeks < 5) return `${weeks} weeks ago`
  const months = Math.floor(days / 30)
  if (months <= 1) return '1 month ago'
  return `${months} months ago`
}

export function trustScoreLabel(user, stats) {
  const xp = user?.xp ?? 0
  const swaps = stats?.approvedSwaps ?? 0
  const rating = Number(user?.rating ?? 0)
  if (rating >= 4.5 && swaps >= 3) return 'Excellent'
  if (xp >= 100 || swaps >= 5) return 'Trusted'
  if (xp >= 35 || swaps >= 2) return 'Growing'
  return 'New'
}

export function profileInitial(name) {
  const trimmed = (name || '').trim()
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?'
}

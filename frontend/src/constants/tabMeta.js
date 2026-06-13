export const TAB_DESCRIPTIONS = {
  overview: "Here's what's happening with your learning journey.",
  skills: 'Add skills you teach or want to learn. Others will find you in Discover and Explore.',
  discover: 'Personalized picks based on what you want to learn.',
  explore: 'Browse skills from the community and send swap requests.',
  requests: 'Respond to people who want to swap skills with you.',
  paid: 'Manage paid sessions, demos, and course progress.',
  wishlist: 'Skills and tutors you saved for later.',
  earnings: 'Revenue and student stats from your paid courses.',
  messages: 'Chat with swap partners and paid session contacts.',
  reviews: 'Leave feedback and see what others said about you.',
  progress: 'XP, achievements, certificates, and leaderboard.',
}

export function tabDescription(tabId) {
  return TAB_DESCRIPTIONS[tabId] || ''
}

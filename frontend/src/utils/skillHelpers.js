/** True if this teach-skill belongs to the logged-in user (cannot swap with yourself). */
export function isOwnTeachSkill(skill, currentUserId) {
  if (!skill || !currentUserId) return false
  const ownerId = skill.userId || skill.user?.id
  return ownerId === currentUserId
}

export function filterOthersSkills(skills, currentUserId) {
  if (!currentUserId) return skills || []
  return (skills || []).filter((s) => !isOwnTeachSkill(s, currentUserId))
}

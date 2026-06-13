export const SKILL_CATEGORIES = [
  'Programming',
  'Design',
  'Marketing',
  'Business',
  'Language',
  'Music',
  'Art',
  'Sports',
  'Cooking',
  'Other',
]

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert']

/** Tracks learners choose for paid teaching (payment is per track). */
export const LEARNING_TRACKS = ['Beginner', 'Intermediate', 'Advanced']

export const USER_CATEGORIES = {
  1: 'Exchanger',
  2: 'Tutor',
  3: 'Learner',
}

export function createEmptyLevelPlans() {
  return {
    Beginner: {
      enabled: true,
      price: '',
      curriculum: '',
      modules: '',
      duration: '',
      practice: '',
      hasAssignments: false,
      hasQuizzes: false,
      hasProject: false,
      hasCodingQuestions: false,
      hasOnlineTest: false,
    },
    Intermediate: {
      enabled: false,
      price: '',
      curriculum: '',
      modules: '',
      duration: '',
      practice: '',
      hasAssignments: false,
      hasQuizzes: false,
      hasProject: false,
      hasCodingQuestions: false,
      hasOnlineTest: false,
    },
    Advanced: {
      enabled: false,
      price: '',
      curriculum: '',
      modules: '',
      duration: '',
      practice: '',
      hasAssignments: false,
      hasQuizzes: false,
      hasProject: false,
      hasCodingQuestions: false,
      hasOnlineTest: false,
    },
  }
}

export function parseLevelPlans(raw) {
  if (!raw || typeof raw !== 'object') return null
  const tracks = {}
  for (const track of LEARNING_TRACKS) {
    const p = raw[track]
    if (!p) continue
    tracks[track] = {
      enabled: Boolean(p.enabled),
      price: p.price != null ? Number(p.price) : null,
      curriculum: p.curriculum || '',
      modules: p.modules || '',
      duration: p.duration || '',
      practice: p.practice || '',
      hasAssignments: Boolean(p.hasAssignments),
      hasQuizzes: Boolean(p.hasQuizzes),
      hasProject: Boolean(p.hasProject),
      hasCodingQuestions: Boolean(p.hasCodingQuestions),
      hasOnlineTest: Boolean(p.hasOnlineTest),
    }
  }
  return tracks
}

export function getMinPaidPrice(levelPlans) {
  const plans = parseLevelPlans(levelPlans)
  if (!plans) return null
  const prices = LEARNING_TRACKS.filter((t) => plans[t]?.enabled && plans[t].price > 0).map(
    (t) => plans[t].price,
  )
  return prices.length ? Math.min(...prices) : null
}

export function getEnabledTracks(levelPlans) {
  const plans = parseLevelPlans(levelPlans)
  if (!plans) return []
  return LEARNING_TRACKS.filter((t) => plans[t]?.enabled && plans[t].price > 0)
}

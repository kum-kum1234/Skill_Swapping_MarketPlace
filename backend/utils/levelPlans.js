const LEARNING_TRACKS = ['Beginner', 'Intermediate', 'Advanced'];

function normalizeLevelPlans(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const plans = {};
  for (const track of LEARNING_TRACKS) {
    const entry = raw[track];
    if (!entry || !entry.enabled) continue;

    const price = entry.price != null ? Number(entry.price) : null;
    if (!price || price <= 0) continue;

    plans[track] = {
      enabled: true,
      price,
      curriculum: String(entry.curriculum || '').trim(),
      modules: String(entry.modules || '').trim(),
      duration: String(entry.duration || '').trim(),
      practice: String(entry.practice || '').trim(),
      hasAssignments: Boolean(entry.hasAssignments),
      hasQuizzes: Boolean(entry.hasQuizzes),
      hasProject: Boolean(entry.hasProject),
      hasCodingQuestions: Boolean(entry.hasCodingQuestions),
      hasOnlineTest: Boolean(entry.hasOnlineTest),
    };
  }

  return Object.keys(plans).length > 0 ? plans : null;
}

function getTrackPlan(levelPlans, track) {
  const plans = typeof levelPlans === 'string' ? JSON.parse(levelPlans) : levelPlans;
  if (!plans || !plans[track]) return null;
  return plans[track];
}

function getMinPrice(levelPlans) {
  const plans = typeof levelPlans === 'string' ? JSON.parse(levelPlans) : levelPlans;
  if (!plans) return null;
  const prices = LEARNING_TRACKS.filter((t) => plans[t]?.enabled && plans[t].price > 0).map(
    (t) => Number(plans[t].price),
  );
  return prices.length ? Math.min(...prices) : null;
}

function attachPricingSummary(skill) {
  const plain = skill.get ? skill.get({ plain: true }) : { ...skill };
  if (plain.levelPlans) {
    plain.minPaidPrice = getMinPrice(plain.levelPlans);
    plain.enabledTracks = LEARNING_TRACKS.filter(
      (t) => plain.levelPlans[t]?.enabled && plain.levelPlans[t].price > 0,
    );
  } else if (plain.price) {
    plain.minPaidPrice = Number(plain.price);
    plain.enabledTracks = [];
  }
  return plain;
}

module.exports = {
  LEARNING_TRACKS,
  normalizeLevelPlans,
  getTrackPlan,
  getMinPrice,
  attachPricingSummary,
};

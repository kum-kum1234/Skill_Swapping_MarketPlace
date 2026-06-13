const { getTrackPlan } = require('./levelPlans');

const DEMO_FREE_MODULES = 1;

/**
 * Split syllabus text into modules. Supports "MODULE 1:", "Module 2 -", or falls back to one module.
 */
function parseModulesFromCurriculum(curriculum) {
  const text = String(curriculum || '').trim();
  if (!text) {
    return [{ index: 0, title: 'Module 1', content: 'Course introduction and first lessons.' }];
  }

  const parts = text.split(/(?=MODULE\s*\d+\s*[:.\-])/gi).filter((p) => p.trim());
  if (parts.length > 1) {
    return parts.map((part, index) => {
      const lines = part.trim().split('\n');
      const firstLine = lines[0] || `Module ${index + 1}`;
      const title = firstLine.replace(/^MODULE\s*\d+\s*[:.\-]?\s*/i, '').trim() || firstLine;
      const content = lines.slice(1).join('\n').trim() || part.trim();
      return { index, title: title.slice(0, 120), content };
    });
  }

  const numbered = text.split(/(?=^\d+[\).\s])/m).filter((p) => p.trim());
  if (numbered.length > 1) {
    return numbered.map((part, index) => {
      const lines = part.trim().split('\n');
      return {
        index,
        title: (lines[0] || `Module ${index + 1}`).slice(0, 120),
        content: lines.slice(1).join('\n').trim() || part.trim(),
      };
    });
  }

  return [{ index: 0, title: 'Module 1', content: text }];
}

function getModulesForBooking(skill, learningLevel) {
  const plan = getTrackPlan(skill?.levelPlans, learningLevel);
  if (plan?.modules?.length) {
    return plan.modules.map((m, index) => ({
      index,
      title: m.title || `Module ${index + 1}`,
      content: m.content || '',
    }));
  }
  return parseModulesFromCurriculum(plan?.curriculum);
}

function enrichBookingModules(booking, skill) {
  const modules = getModulesForBooking(skill, booking.learningLevel);
  const completed = Array.isArray(booking.completedModules)
    ? booking.completedModules
    : typeof booking.completedModules === 'string'
      ? JSON.parse(booking.completedModules || '[]')
      : [];

  const completedSet = new Set(completed.map(Number));
  const now = new Date();
  const isDemoActive = booking.status === 'demo' && now < new Date(booking.demoEndsAt);
  const isPaid = ['paid', 'completed'].includes(booking.status);
  const isPaymentPending =
    booking.status === 'payment_pending' ||
    (booking.status === 'demo' && now >= new Date(booking.demoEndsAt));

  const enrichedModules = modules.map((mod) => {
    const isCompleted = completedSet.has(mod.index);
    let locked = false;
    let lockReason = null;

    if (isPaid) {
      locked = false;
    } else if (isPaymentPending) {
      locked = true;
      lockReason = 'Payment pending — pay to unlock all modules and live sessions.';
    } else if (isDemoActive) {
      if (mod.index >= DEMO_FREE_MODULES) {
        locked = true;
        lockReason = 'Unlock after payment — demo includes Module 1 only.';
      }
    } else {
      locked = true;
      lockReason = 'Pay to access this course.';
    }

    return {
      ...mod,
      completed: isCompleted,
      locked,
      lockReason,
      accessible: !locked,
    };
  });

  let canJoinSession = false;
  let joinBlockedMessage = null;

  if (isPaid) {
    canJoinSession = true;
  } else if (isDemoActive) {
    canJoinSession = true;
    joinBlockedMessage = null;
  } else if (isPaymentPending) {
    canJoinSession = false;
    joinBlockedMessage =
      'Your 10-day free demo has ended. Payment is pending — pay now to join sessions and unlock all modules.';
  } else {
    canJoinSession = false;
    joinBlockedMessage = 'Complete payment to join live sessions.';
  }

  const demoModulesCompleted = enrichedModules.filter((m) => m.completed && m.index < DEMO_FREE_MODULES).length;
  const canCompleteMoreInDemo =
    isDemoActive && demoModulesCompleted < DEMO_FREE_MODULES && !isPaymentPending;

  return {
    modules: enrichedModules,
    totalModules: modules.length,
    demoModuleLimit: DEMO_FREE_MODULES,
    canJoinSession,
    joinBlockedMessage,
    isPaymentPending,
    isDemoActive,
    canCompleteMoreInDemo,
    demoModulesCompleted,
  };
}

module.exports = {
  DEMO_FREE_MODULES,
  parseModulesFromCurriculum,
  getModulesForBooking,
  enrichBookingModules,
};

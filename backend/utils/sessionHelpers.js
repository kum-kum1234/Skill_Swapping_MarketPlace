const SESSION_FIELDS = [
  'scheduledAt',
  'sessionMode',
  'recordingUrl',
  'recordingTitle',
  'recordingDescription',
  'recordingUploadedAt',
];

function enrichSession(entity) {
  const plain = entity.get ? entity.get({ plain: true }) : { ...entity };
  const now = new Date();
  plain.hasScheduledLive =
    plain.sessionMode === 'live' && plain.scheduledAt && plain.status !== 'pending';
  plain.hasRecording = Boolean(plain.recordingUrl);
  plain.canJoinLive =
    plain.sessionMode === 'live' &&
    plain.meetingLink &&
    plain.scheduledAt &&
    new Date(plain.scheduledAt) <= new Date(now.getTime() + 15 * 60 * 1000);
  plain.scheduledPassed = plain.scheduledAt ? new Date(plain.scheduledAt) < now : false;
  const activeStatuses = ['approved', 'demo', 'paid'];
  plain.canUploadRecording = activeStatuses.includes(plain.status) && !plain.hasRecording;
  return plain;
}

function assertSessionParticipant(entity, userId) {
  const senderKey = entity.senderId !== undefined ? 'senderId' : null;
  const receiverKey = entity.receiverId !== undefined ? 'receiverId' : null;
  const learnerKey = entity.learnerId !== undefined ? 'learnerId' : null;
  const teacherKey = entity.teacherId !== undefined ? 'teacherId' : null;

  const participants = [senderKey, receiverKey, learnerKey, teacherKey]
    .filter(Boolean)
    .map((key) => entity[key]);

  if (!participants.includes(userId)) {
    return false;
  }
  return true;
}

function isTeacherForEntity(entity, userId) {
  if (entity.receiverId !== undefined) return entity.receiverId === userId;
  if (entity.teacherId !== undefined) return entity.teacherId === userId;
  return false;
}

module.exports = {
  SESSION_FIELDS,
  enrichSession,
  assertSessionParticipant,
  isTeacherForEntity,
};

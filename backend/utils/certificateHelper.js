const { Certificate } = require('../models');

async function issueCertificate({ userId, skillName, sourceType, sourceId, learningLevel }) {
  const existing = await Certificate.findOne({
    where: { userId, sourceType, sourceId },
  });
  if (existing) return existing;
  return Certificate.create({
    userId,
    skillName,
    sourceType,
    sourceId,
    learningLevel: learningLevel || null,
  });
}

module.exports = { issueCertificate };

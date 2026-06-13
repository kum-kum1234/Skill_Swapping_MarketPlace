const { Request, PaidBooking, User, Skill } = require('../models');
const { uploadRecordingMiddleware, publicRecordingUrl } = require('../services/recordingStorage');
const {
  enrichSession,
  assertSessionParticipant,
  isTeacherForEntity,
} = require('../utils/sessionHelpers');
const { Op } = require('sequelize');

function parseScheduledAt(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { error: 'Invalid date/time for session' };
  }
  if (date.getTime() < Date.now() - 60 * 1000) {
    return { error: 'Session time must be in the future' };
  }
  return { date };
}

async function loadRequest(id) {
  return Request.findByPk(id);
}

async function loadBooking(id) {
  return PaidBooking.findByPk(id);
}

const scheduleRequest = async (req, res) => {
  try {
    const request = await loadRequest(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    if (!assertSessionParticipant(request, req.user.id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (request.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Schedule can only be set for approved requests',
      });
    }
    if (!isTeacherForEntity(request, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Only the teacher (receiver) can set the live session time',
      });
    }

    const parsed = parseScheduledAt(req.body.scheduledAt);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    await request.update({
      scheduledAt: parsed.date,
      schedule: parsed.date,
      sessionMode: 'live',
      meetingLink: request.meetingLink || `https://meet.jit.si/SkillSwap-${request.id}`,
    });

    const plain = enrichSession(request);
    res.status(200).json({
      success: true,
      message: 'Live session scheduled',
      data: { request: plain },
    });
  } catch (error) {
    console.error('Schedule request error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

const useRecordingForRequest = async (req, res) => {
  try {
    const request = await loadRequest(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    if (!isTeacherForEntity(request, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Only the teacher can switch to a recorded session',
      });
    }
    if (request.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Request must be approved' });
    }

    await request.update({ sessionMode: 'recorded' });
    res.status(200).json({
      success: true,
      message: 'You can upload a recorded lecture for your learner',
      data: { request: enrichSession(request) },
    });
  } catch (error) {
    console.error('Recording mode request error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

const uploadRequestRecording = (req, res) => {
  uploadRecordingMiddleware(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    try {
      const request = await loadRequest(req.params.id);
      if (!request) {
        return res.status(404).json({ success: false, message: 'Request not found' });
      }
      if (!isTeacherForEntity(request, req.user.id)) {
        return res.status(403).json({
          success: false,
          message: 'Only the teacher can upload recordings',
        });
      }
      if (request.status !== 'approved') {
        return res.status(400).json({ success: false, message: 'Request must be approved' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No video file uploaded' });
      }

      const { recordingTitle, recordingDescription } = req.body;
      const recordingUrl = publicRecordingUrl(req.file.filename);

      await request.update({
        sessionMode: 'recorded',
        recordingUrl,
        recordingTitle: recordingTitle?.trim() || `Session: ${request.skill}`,
        recordingDescription: recordingDescription?.trim() || null,
        recordingUploadedAt: new Date(),
      });

      res.status(200).json({
        success: true,
        message: 'Recording uploaded. Your learner can watch anytime.',
        data: { request: enrichSession(request) },
      });
    } catch (error) {
      console.error('Upload request recording error:', error);
      res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
  });
};

const scheduleBooking = async (req, res) => {
  try {
    const booking = await loadBooking(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (!assertSessionParticipant(booking, req.user.id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (!['demo', 'paid'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Schedule is available during demo or after payment',
      });
    }
    if (!isTeacherForEntity(booking, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Only the teacher can set the live session time',
      });
    }

    const parsed = parseScheduledAt(req.body.scheduledAt);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    await booking.update({
      scheduledAt: parsed.date,
      sessionMode: 'live',
      meetingLink: booking.meetingLink || `https://meet.jit.si/ssm-paid-${booking.id}`,
    });

    res.status(200).json({
      success: true,
      message: 'Live session scheduled',
      data: { booking: enrichSession(booking) },
    });
  } catch (error) {
    console.error('Schedule booking error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

const useRecordingForBooking = async (req, res) => {
  try {
    const booking = await loadBooking(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (!isTeacherForEntity(booking, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Only the teacher can switch to a recorded session',
      });
    }
    if (!['demo', 'paid'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: 'Booking is not active' });
    }

    await booking.update({ sessionMode: 'recorded' });
    res.status(200).json({
      success: true,
      message: 'You can upload a recorded lecture for your learner',
      data: { booking: enrichSession(booking) },
    });
  } catch (error) {
    console.error('Recording mode booking error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

const uploadBookingRecording = (req, res) => {
  uploadRecordingMiddleware(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    try {
      const booking = await loadBooking(req.params.id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
      }
      if (!isTeacherForEntity(booking, req.user.id)) {
        return res.status(403).json({
          success: false,
          message: 'Only the teacher can upload recordings',
        });
      }
      if (!['demo', 'paid'].includes(booking.status)) {
        return res.status(400).json({ success: false, message: 'Booking is not active' });
      }
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No video file uploaded' });
      }

      const { recordingTitle, recordingDescription } = req.body;
      const recordingUrl = publicRecordingUrl(req.file.filename);

      await booking.update({
        sessionMode: 'recorded',
        recordingUrl,
        recordingTitle: recordingTitle?.trim() || `${booking.skillName} — ${booking.learningLevel}`,
        recordingDescription: recordingDescription?.trim() || null,
        recordingUploadedAt: new Date(),
      });

      res.status(200).json({
        success: true,
        message: 'Recording uploaded. Your learner can watch anytime.',
        data: { booking: enrichSession(booking) },
      });
    } catch (error) {
      console.error('Upload booking recording error:', error);
      res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
  });
};

const getUpcomingSessions = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();

    // Get upcoming swap requests
    const requests = await Request.findAll({
      where: {
        [Op.or]: [
          { senderId: userId },
          { receiverId: userId },
        ],
        status: 'approved',
        scheduledAt: {
          [Op.gte]: now,
        },
      },
      order: [['scheduledAt', 'ASC']],
    });

    // Get upcoming paid bookings
    const bookings = await PaidBooking.findAll({
      where: {
        [Op.or]: [
          { learnerId: userId },
          { teacherId: userId },
        ],
        status: {
          [Op.in]: ['demo', 'paid'],
        },
        scheduledAt: {
          [Op.gte]: now,
        },
      },
      order: [['scheduledAt', 'ASC']],
    });

    // Combine and format sessions
    const sessions = [
      ...requests.map(r => enrichSession(r)),
      ...bookings.map(b => enrichSession(b)),
    ].sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));

    res.status(200).json({
      success: true,
      data: { sessions },
    });
  } catch (error) {
    console.error('Get upcoming sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching upcoming sessions',
      error: error.message,
    });
  }
};

module.exports = {
  scheduleRequest,
  useRecordingForRequest,
  uploadRequestRecording,
  scheduleBooking,
  useRecordingForBooking,
  uploadBookingRecording,
  getUpcomingSessions,
};

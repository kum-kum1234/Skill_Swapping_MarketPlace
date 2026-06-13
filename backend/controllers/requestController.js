const { Request, User, Skill } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { enrichSession } = require('../utils/sessionHelpers');

const userInclude = [
  {
    model: User,
    as: 'sender',
    attributes: ['id', 'name', 'email', 'bio', 'category', 'profilePhoto', 'rating', 'xp'],
  },
  {
    model: User,
    as: 'receiver',
    attributes: ['id', 'name', 'email', 'bio', 'category', 'profilePhoto', 'rating', 'xp'],
  },
];

async function loadRequestWithUsers(id) {
  return Request.findByPk(id, { include: userInclude });
}

// Send request
const sendRequest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { receiverId, skillId, message } = req.body;
    const senderId = req.user.id;

    if (receiverId === senderId) {
      return res.status(400).json({
        success: false,
        message:
          'You cannot send a swap request to yourself. Explore other users\' skills to learn in exchange.',
      });
    }

    // Check if receiver exists
    const receiver = await User.findByPk(receiverId);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'Receiver not found'
      });
    }

    // Tutors teach only; they do not send swap requests
    if (req.user.category === 2) {
      return res.status(403).json({
        success: false,
        message: 'Tutors cannot send swap requests. Use Exchanger or Learner role.',
      });
    }

    if (receiver.category === 2) {
      return res.status(403).json({
        success: false,
        message: 'Tutors cannot receive requests'
      });
    }

    // Check if request already exists
    const existingRequest = await Request.findOne({
      where: {
        senderId,
        receiverId,
        status: 'pending'
      }
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'Request already sent and pending'
      });
    }

    const skillRecord = await Skill.findOne({
      where: {
        userId: receiverId,
        isActive: true,
        type: 'have',
        [Op.or]: [{ id: skillId }, { name: skillId }],
      },
    });

    if (!skillRecord) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found on that user\'s profile',
      });
    }

    if (skillRecord.userId === senderId) {
      return res.status(400).json({
        success: false,
        message:
          'This is your own teaching skill. Add a "want to learn" skill under My Skills, then request swaps with other members.',
      });
    }

    if (!skillRecord.isSwapAvailable) {
      return res.status(400).json({
        success: false,
        message: 'This skill is only available for paid teaching. Use Book Paid Session.',
      });
    }

    const skillName = skillRecord.name;

    // Create request
    const request = await Request.create({
      senderId,
      receiverId,
      skill: skillName,
      sessionType: 'free',
      message,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    });

    res.status(201).json({
      success: true,
      message: 'Request sent successfully',
      data: { request }
    });
  } catch (error) {
    console.error('Send request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get user requests
const getRequests = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    const offset = (page - 1) * limit;

    const whereClause = {
      [Op.or]: [
        { senderId: userId },
        { receiverId: userId }
      ]
    };

    if (status) {
      whereClause.status = status;
    }

    const requests = await Request.findAndCountAll({
      where: whereClause,
      include: userInclude,
      limit: parseInt(limit, 10) || 50,
      offset,
      order: [['createdAt', 'DESC']]
    });

    const enriched = requests.rows.map((row) => enrichSession(row));

    res.status(200).json({
      success: true,
      data: {
        requests: enriched,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: requests.count,
          pages: Math.ceil(requests.count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Approve request
const approveRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const request = await Request.findByPk(id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    if (request.receiverId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only approve requests sent to you'
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Request cannot be approved'
      });
    }

    const meetingLink = `https://meet.jit.si/SkillSwap-${request.id}`;
    const { scheduledAt } = req.body;
    const updates = {
      status: 'approved',
      meetingLink,
      sessionMode: 'live',
    };
    if (scheduledAt) {
      const when = new Date(scheduledAt);
      if (!Number.isNaN(when.getTime())) {
        updates.scheduledAt = when;
        updates.schedule = when;
      }
    }

    await request.update(updates);

    await User.increment({ xp: 25 }, { where: { id: request.senderId } });

    const updatedRequest = await loadRequestWithUsers(id);
    const plain = enrichSession(updatedRequest);

    res.status(200).json({
      success: true,
      message: 'Request approved successfully',
      data: { request: plain },
    });
  } catch (error) {
    console.error('Approve request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Reject request
const rejectRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user.id;

    const request = await Request.findByPk(id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    if (request.receiverId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only reject requests sent to you'
      });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Request cannot be rejected'
      });
    }

    await request.update({
      status: 'rejected',
      message: reason || 'Request rejected',
    });

    const updatedRequest = await loadRequestWithUsers(id);

    res.status(200).json({
      success: true,
      message: 'Request rejected successfully',
      data: { request: updatedRequest },
    });
  } catch (error) {
    console.error('Reject request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Pending incoming requests count (for notifications)
const getPendingIncomingCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await Request.count({
      where: { receiverId: userId, status: 'pending' },
    });
    const recent = await Request.findAll({
      where: { receiverId: userId, status: 'pending' },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'rating', 'xp'],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 10,
    });
    res.status(200).json({
      success: true,
      data: { count, recent },
    });
  } catch (error) {
    console.error('Pending count error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get single request with full details
const getRequestById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const request = await loadRequestWithUsers(id);

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    if (request.senderId !== userId && request.receiverId !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.status(200).json({
      success: true,
      data: { request: enrichSession(request) },
    });
  } catch (error) {
    console.error('Get request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Mark approved session as completed
const completeRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const request = await Request.findByPk(id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found',
      });
    }

    if (request.senderId !== userId && request.receiverId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only complete requests you are part of',
      });
    }

    if (request.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Only approved requests can be marked completed',
      });
    }

    await request.update({ status: 'completed' });

    const { issueCertificate } = require('../utils/certificateHelper');
    await issueCertificate({
      userId: request.senderId,
      skillName: request.skill,
      sourceType: 'swap',
      sourceId: request.id,
    });
    await issueCertificate({
      userId: request.receiverId,
      skillName: request.skill,
      sourceType: 'swap',
      sourceId: request.id,
    });

    const { awardAchievement } = require('./gamificationController');
    await awardAchievement(request.senderId, 'first_exchange', 25);
    await awardAchievement(request.receiverId, 'first_exchange', 25);

    const updatedRequest = await loadRequestWithUsers(id);

    res.status(200).json({
      success: true,
      message: 'Request marked as completed',
      data: { request: updatedRequest },
    });
  } catch (error) {
    console.error('Complete request error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

module.exports = {
  sendRequest,
  getRequests,
  getRequestById,
  getPendingIncomingCount,
  approveRequest,
  rejectRequest,
  completeRequest,
};

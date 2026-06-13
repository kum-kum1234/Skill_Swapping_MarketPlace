const { Message, User, Request, PaidBooking } = require('../models');
const { Op } = require('sequelize');

const getConversation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { partnerId } = req.params;

    const partner = await User.findByPk(partnerId, {
      attributes: ['id', 'name', 'profilePhoto'],
    });
    if (!partner) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const messages = await Message.findAll({
      where: {
        [Op.or]: [
          { senderId: userId, receiverId: partnerId },
          { senderId: partnerId, receiverId: userId },
        ],
      },
      order: [['createdAt', 'ASC']],
      limit: 100,
    });

    res.status(200).json({
      success: true,
      data: { partner, messages },
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { receiverId, message, requestId, bookingId } = req.body;
    const senderId = req.user.id;

    if (!receiverId || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Receiver and message are required',
      });
    }

    const receiver = await User.findByPk(receiverId);
    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Receiver not found' });
    }

    const newMessage = await Message.create({
      senderId,
      receiverId,
      message: message.trim(),
      requestId: requestId || null,
      bookingId: bookingId || null,
    });

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: { message: newMessage },
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const getContacts = async (req, res) => {
  try {
    const userId = req.user.id;

    const [swapRequests, bookings] = await Promise.all([
      Request.findAll({
        where: {
          status: { [Op.in]: ['approved', 'completed'] },
          [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        },
        include: [
          { model: User, as: 'sender', attributes: ['id', 'name'] },
          { model: User, as: 'receiver', attributes: ['id', 'name'] },
        ],
      }),
      PaidBooking.findAll({
        where: {
          status: { [Op.in]: ['demo', 'paid', 'completed'] },
          [Op.or]: [{ learnerId: userId }, { teacherId: userId }],
        },
        include: [
          { model: User, as: 'learner', attributes: ['id', 'name'] },
          { model: User, as: 'teacher', attributes: ['id', 'name'] },
        ],
      }),
    ]);

    const contactMap = new Map();

    for (const req of swapRequests) {
      const partner = req.senderId === userId ? req.receiver : req.sender;
      if (partner?.id) {
        contactMap.set(partner.id, {
          id: partner.id,
          name: partner.name,
          context: `Swap: ${req.skill}`,
          source: 'swap',
        });
      }
    }

    for (const b of bookings) {
      const partner = b.learnerId === userId ? b.teacher : b.learner;
      if (partner?.id) {
        contactMap.set(partner.id, {
          id: partner.id,
          name: partner.name,
          context: `Paid: ${b.skillName}`,
          source: 'paid',
          bookingId: b.id,
        });
      }
    }

    const messages = await Message.findAll({
      where: {
        [Op.or]: [{ senderId: userId }, { receiverId: userId }],
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name'] },
        { model: User, as: 'receiver', attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    for (const msg of messages) {
      const partner = msg.senderId === userId ? msg.receiver : msg.sender;
      if (partner) {
        const existing = contactMap.get(partner.id) || {
          id: partner.id,
          name: partner.name,
        };
        contactMap.set(partner.id, {
          ...existing,
          name: partner.name,
          lastMessage: msg.message,
          lastAt: msg.createdAt,
        });
      }
    }

    res.status(200).json({
      success: true,
      data: { contacts: Array.from(contactMap.values()) },
    });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

module.exports = {
  getConversation,
  sendMessage,
  getContacts,
};

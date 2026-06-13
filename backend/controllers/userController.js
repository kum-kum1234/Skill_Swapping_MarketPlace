const { User, Skill, Request } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

const publicUserAttrs = [
  'id',
  'name',
  'email',
  'bio',
  'category',
  'rating',
  'xp',
  'profilePhoto',
  'createdAt',
];

// Get another user's public profile
const getProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: publicUserAttrs,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const skills = await Skill.findAll({
      where: { userId: id, isActive: true },
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      data: { user, skills },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Dashboard stats for current user
const getStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const [skillsHave, skillsWant, pendingIncoming, approvedSwaps] = await Promise.all([
      Skill.count({ where: { userId, type: 'have', isActive: true } }),
      Skill.count({ where: { userId, type: 'want', isActive: true } }),
      Request.count({
        where: { receiverId: userId, status: 'pending' },
      }),
      Request.count({
        where: {
          status: { [Op.in]: ['approved', 'completed'] },
          [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        skillsHave,
        skillsWant,
        pendingIncoming,
        approvedSwaps,
        userCategory: req.user.category,
        rating: req.user.rating,
        xp: req.user.xp,
      },
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Search users by name, bio, or skill name
const searchUsers = async (req, res) => {
  try {
    const { query, category, skill, page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const currentUserId = req.user.id;

    const userWhere = {
      id: { [Op.ne]: currentUserId },
    };

    if (query) {
      userWhere[Op.or] = [
        { name: { [Op.like]: `%${query}%` } },
        { bio: { [Op.like]: `%${query}%` } },
      ];
    }

    if (category) {
      userWhere.category = Number(category);
    }

    const skillInclude = {
      model: Skill,
      as: 'skills',
      where: { isActive: true, type: 'have' },
      required: false,
    };

    if (skill) {
      skillInclude.where = {
        ...skillInclude.where,
        name: { [Op.like]: `%${skill}%` },
      };
      skillInclude.required = true;
    }

    const users = await User.findAndCountAll({
      where: userWhere,
      attributes: publicUserAttrs,
      include: [skillInclude],
      limit: Number(limit),
      offset,
      order: [['rating', 'DESC'], ['xp', 'DESC']],
      distinct: true,
    });

    res.status(200).json({
      success: true,
      data: {
        users: users.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: users.count,
          pages: Math.ceil(users.count / Number(limit)) || 1,
        },
      },
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const updateAvailability = async (req, res) => {
  try {
    const { availabilitySchedule } = req.body;
    if (!availabilitySchedule || typeof availabilitySchedule !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'availabilitySchedule object is required',
      });
    }
    const user = await User.findByPk(req.user.id);
    await user.update({ availabilitySchedule });
    res.status(200).json({
      success: true,
      message: 'Availability updated',
      data: { availabilitySchedule: user.availabilitySchedule },
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = {
  getProfile,
  getStats,
  searchUsers,
  updateAvailability,
};

const { Skill, User } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const {
  normalizeLevelPlans,
  getMinPrice,
  attachPricingSummary,
  getTrackPlan,
} = require('../utils/levelPlans');

// Add new skill
const addSkill = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array(),
      });
    }

    const {
      name,
      type,
      category,
      level,
      isSwapAvailable = true,
      isPaidAvailable = false,
      price,
      levelPlans: rawPlans,
    } = req.body;
    const userId = req.user.id;

    const teachSkill = type === 'have';
    const swapOn = teachSkill ? Boolean(isSwapAvailable) : false;
    const paidOn = teachSkill ? Boolean(isPaidAvailable) : false;

    let levelPlans = null;
    let sessionPrice = null;

    if (paidOn) {
      levelPlans = normalizeLevelPlans(rawPlans);
      if (!levelPlans) {
        return res.status(400).json({
          success: false,
          message:
            'Add at least one learning track (Beginner, Intermediate, or Advanced) with price and details',
        });
      }
      sessionPrice = getMinPrice(levelPlans);
    } else if (price != null) {
      sessionPrice = Number(price);
    }

    if (teachSkill && !swapOn && !paidOn) {
      return res.status(400).json({
        success: false,
        message: 'Enable at least one mode: Skill Swap or Paid Teaching',
      });
    }

    const skill = await Skill.create({
      name: name.trim(),
      type,
      userId,
      category,
      level,
      isSwapAvailable: teachSkill ? swapOn : false,
      isPaidAvailable: paidOn,
      price: paidOn ? sessionPrice : null,
      levelPlans: paidOn ? levelPlans : null,
    });

    const userSkillsCount = await Skill.count({ where: { userId } });
    if (userSkillsCount === 1) {
      const { awardAchievement } = require('./gamificationController');
      await awardAchievement(userId, 'first_skill', 10);
    }

    res.status(201).json({
      success: true,
      message: 'Skill created successfully',
      data: { skill: attachPricingSummary(skill) },
    });
  } catch (error) {
    console.error('Add skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const getUserSkills = async (req, res) => {
  try {
    const { type } = req.query;
    const userId = req.user.id;

    const whereClause = { userId, isActive: true };
    if (type) {
      whereClause.type = type;
    }

    const skills = await Skill.findAll({
      where: whereClause,
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      data: { skills: skills.map(attachPricingSummary) },
    });
  } catch (error) {
    console.error('Get user skills error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const getSkillById = async (req, res) => {
  try {
    const { id } = req.params;

    const skill = await Skill.findOne({
      where: { id, isActive: true, type: 'have' },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'rating', 'xp', 'category', 'bio', 'email'],
        },
      ],
    });

    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found',
      });
    }

    res.status(200).json({
      success: true,
      data: { skill: attachPricingSummary(skill) },
    });
  } catch (error) {
    console.error('Get skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const exploreSkills = async (req, res) => {
  try {
    const userId = req.user.id;
    const { category, search } = req.query;

    const whereClause = {
      type: 'have',
      isActive: true,
      userId: { [Op.ne]: userId },
      [Op.or]: [{ isSwapAvailable: true }, { isPaidAvailable: true }],
    };

    if (category) {
      whereClause.category = category;
    }

    if (search) {
      whereClause.name = { [Op.like]: `%${search}%` };
    }

    const skills = await Skill.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'rating', 'xp', 'category', 'bio', 'email'],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 80,
    });

    const filtered = skills.filter((skill) => {
      const plain = skill.get ? skill.get({ plain: true }) : skill;
      if (plain.isPaidAvailable) return true;
      if (plain.isSwapAvailable && plain.user?.category !== 2) return true;
      return false;
    });

    res.status(200).json({
      success: true,
      data: { skills: filtered.map(attachPricingSummary) },
    });
  } catch (error) {
    console.error('Explore skills error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const deleteSkill = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const skill = await Skill.findOne({ where: { id, userId } });
    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found',
      });
    }

    await skill.update({ isActive: false });

    res.status(200).json({
      success: true,
      message: 'Skill removed',
    });
  } catch (error) {
    console.error('Delete skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

module.exports = {
  addSkill,
  getUserSkills,
  getSkillById,
  exploreSkills,
  deleteSkill,
  getTrackPlan,
};

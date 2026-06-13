const { User, Skill, Request, Course, Enrollment } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

const userPublicAttrs = ['id', 'name', 'profilePhoto', 'rating', 'xp', 'category', 'bio'];

function isSkillVisible(skill) {
  const plain = skill.get ? skill.get({ plain: true }) : skill;
  if (plain.isPaidAvailable) return true;
  if (plain.isSwapAvailable && plain.user?.category !== 2) return true;
  return false;
}

// Personalized discover feed (trending skills, matches, recent activity)
const getFeed = async (req, res) => {
  try {
    const userId = req.user?.id;

    const trendingSkills = await Skill.findAll({
      where: { type: 'have', isActive: true },
      attributes: [
        'name',
        'category',
        [sequelize.fn('COUNT', sequelize.col('Skill.id')), 'offerCount'],
      ],
      group: ['name', 'category'],
      order: [[sequelize.literal('offerCount'), 'DESC']],
      limit: 8,
      raw: true,
    });

    let recommendedSkills = [];
    if (userId) {
      const wantSkills = await Skill.findAll({
        where: { userId, type: 'want', isActive: true },
        attributes: ['name', 'category'],
      });
      const wantNames = wantSkills.map((s) => s.name);
      const wantCategories = [...new Set(wantSkills.map((s) => s.category))];

      if (wantNames.length > 0 || wantCategories.length > 0) {
        const matchWhere = [];
        if (wantNames.length > 0) {
          matchWhere.push({ name: { [Op.in]: wantNames } });
        }
        if (wantCategories.length > 0) {
          matchWhere.push({ category: { [Op.in]: wantCategories } });
        }

        const rawRec = await Skill.findAll({
          where: {
            type: 'have',
            isActive: true,
            userId: { [Op.ne]: userId },
            [Op.or]: matchWhere,
          },
          include: [
            {
              model: User,
              as: 'user',
              attributes: userPublicAttrs,
            },
          ],
          order: [['createdAt', 'DESC']],
          limit: 24,
        });
        recommendedSkills = rawRec.filter(isSkillVisible).slice(0, 12);
      }
    }

    const recentWhere = { type: 'have', isActive: true };
    if (userId) {
      recentWhere.userId = { [Op.ne]: userId };
    }
    const rawRecent = await Skill.findAll({
      where: recentWhere,
      include: [
        {
          model: User,
          as: 'user',
          attributes: userPublicAttrs,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 20,
    });
    const recentSkills = rawRecent.filter(isSkillVisible).slice(0, 10);

    let recentActivity = [];
    if (userId) {
      recentActivity = await Request.findAll({
        where: {
          status: { [Op.in]: ['approved', 'completed'] },
          [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        },
        include: [
          { model: User, as: 'sender', attributes: ['id', 'name'] },
          { model: User, as: 'receiver', attributes: ['id', 'name'] },
        ],
        order: [['updatedAt', 'DESC']],
        limit: 5,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        trendingSkills,
        recommendedSkills,
        recentSkills,
        recentActivity,
        personalization: {
          hasWantedSkills: userId
            ? (await Skill.count({ where: { userId, type: 'want', isActive: true } })) > 0
            : false,
        },
      },
    });
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Skill matches based on what the user wants to learn
const getRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    const wantSkills = await Skill.findAll({
      where: { userId, type: 'want', isActive: true },
      attributes: ['name', 'category'],
    });

    if (wantSkills.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          recommendations: [],
          message: 'Add skills you want to learn under My Skills to get recommendations.',
        },
      });
    }

    const wantNames = wantSkills.map((s) => s.name);
    const wantCategories = [...new Set(wantSkills.map((s) => s.category))];

    const raw = await Skill.findAll({
      where: {
        type: 'have',
        isActive: true,
        userId: { [Op.ne]: userId },
        [Op.or]: [
          { name: { [Op.in]: wantNames } },
          { category: { [Op.in]: wantCategories } },
        ],
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: userPublicAttrs,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 40,
    });
    const recommendations = raw.filter(isSkillVisible).slice(0, 20);

    res.status(200).json({
      success: true,
      data: { recommendations },
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Learner-specific recommendations based on enrolled courses and search history
const getLearnerRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get learner's enrolled courses to understand interests
    const enrollments = await Enrollment.findAll({
      where: { userId },
      include: [
        {
          model: Course,
          as: 'course',
          attributes: ['category', 'courseTitle'],
        },
      ],
    });

    // Get learner's search history (if available)
    const userCategories = [...new Set(enrollments.map((e) => e.course?.category).filter(Boolean))];

    // Find recommended courses based on categories
    const whereClause = {};
    if (userCategories.length > 0) {
      whereClause.category = { [Op.in]: userCategories };
    }

    const recommendedCourses = await Course.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'tutor',
          attributes: userPublicAttrs,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    res.status(200).json({
      success: true,
      data: {
        recommendations: recommendedCourses,
        basedOn: userCategories.length > 0 ? `Your enrolled courses in ${userCategories.join(', ')}` : 'Popular courses',
      },
    });
  } catch (error) {
    console.error('Get learner recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Trending courses based on enrollment count
const getTrendingCourses = async (req, res) => {
  try {
    const trendingCourses = await Course.findAll({
      include: [
        {
          model: User,
          as: 'tutor',
          attributes: userPublicAttrs,
        },
        {
          model: Enrollment,
          as: 'enrollments',
          attributes: ['id'],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    // Calculate enrollment counts
    const coursesWithStats = trendingCourses.map((course) => ({
      ...course.toJSON(),
      studentCount: course.enrollments?.length || 0,
    }));

    // Sort by enrollment count
    coursesWithStats.sort((a, b) => b.studentCount - a.studentCount);

    res.status(200).json({
      success: true,
      data: {
        trendingCourses: coursesWithStats.slice(0, 10),
      },
    });
  } catch (error) {
    console.error('Get trending courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

module.exports = {
  getFeed,
  getRecommendations,
  getLearnerRecommendations,
  getTrendingCourses,
};

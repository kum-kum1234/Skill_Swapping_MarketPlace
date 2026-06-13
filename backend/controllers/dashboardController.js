const { Op } = require('sequelize');
const {
  User,
  Skill,
  Request,
  PaidBooking,
  Review,
  Certificate,
  Wishlist,
  Achievement,
} = require('../models');
const { tabsForCategory } = require('../utils/roleTabs');

const getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId, {
      attributes: ['id', 'name', 'category', 'xp', 'rating', 'availabilitySchedule'],
    });

    const category = user.category;

    const [
      teachSkills,
      wantSkills,
      pendingIncoming,
      activeSwaps,
      completedSwaps,
      learnerBookings,
      teacherBookings,
      certificates,
      wishlistCount,
      achievements,
    ] = await Promise.all([
      Skill.count({ where: { userId, type: 'have', isActive: true } }),
      Skill.count({ where: { userId, type: 'want', isActive: true } }),
      Request.count({ where: { receiverId: userId, status: 'pending' } }),
      Request.count({
        where: {
          status: 'approved',
          [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        },
      }),
      Request.count({
        where: {
          status: 'completed',
          [Op.or]: [{ senderId: userId }, { receiverId: userId }],
        },
      }),
      PaidBooking.count({ where: { learnerId: userId } }),
      PaidBooking.count({ where: { teacherId: userId } }),
      Certificate.count({ where: { userId } }),
      Wishlist.count({ where: { userId } }),
      Achievement.count({ where: { userId } }),
    ]);

    let tutorEarnings = null;
    if (category === 2) {
      const paidRows = await PaidBooking.findAll({
        where: { teacherId: userId, status: { [Op.in]: ['paid', 'completed'] } },
        attributes: ['price', 'status'],
      });
      const totalRevenue = paidRows.reduce((s, b) => s + Number(b.price), 0);
      const studentIds = new Set(
        (
          await PaidBooking.findAll({
            where: { teacherId: userId },
            attributes: ['learnerId'],
          })
        ).map((b) => b.learnerId),
      );
      tutorEarnings = {
        totalRevenue,
        paidSessions: paidRows.length,
        totalStudents: studentIds.size,
        activeBookings: await PaidBooking.count({
          where: { teacherId: userId, status: { [Op.in]: ['demo', 'paid'] } },
        }),
      };
    }

    const progress = {
      swapsCompleted: completedSwaps,
      swapsActive: activeSwaps,
      coursesAsLearner: learnerBookings,
      coursesAsTeacher: teacherBookings,
      certificatesEarned: certificates,
      achievementsUnlocked: achievements,
      xp: user.xp,
    };

    res.status(200).json({
      success: true,
      data: {
        user,
        category,
        categoryLabel: { 1: 'Exchanger', 2: 'Tutor', 3: 'Learner' }[category],
        tabs: tabsForCategory(category),
        stats: {
          teachSkills,
          wantSkills,
          pendingIncoming,
          wishlistCount,
        },
        tutorEarnings,
        progress,
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

const getCertificates = async (req, res) => {
  try {
    const certs = await Certificate.findAll({
      where: { userId: req.user.id },
      order: [['issuedAt', 'DESC']],
    });
    res.status(200).json({ success: true, data: { certificates: certs } });
  } catch (error) {
    console.error('Certificates error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = { getDashboard, getCertificates };

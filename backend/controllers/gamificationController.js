const { Achievement, User, Review } = require('../models');
const { Op } = require('sequelize');

// Get user achievements
const getUserAchievements = async (req, res) => {
  try {
    const userId = req.user.id;

    const achievements = await Achievement.findAll({
      where: { userId },
      order: [['unlockedAt', 'DESC']]
    });

    // Calculate next achievements
    const allAchievements = [
      { badge: 'first_skill', name: 'First Skill', description: 'Added your first skill', xp: 10, icon: '🎯' },
      { badge: 'first_exchange', name: 'First Exchange', description: 'Completed your first skill exchange', xp: 25, icon: '🤝' },
      { badge: '5_exchanges', name: 'Helper', description: 'Completed 5 skill exchanges', xp: 50, icon: '🌟' },
      { badge: '10_exchanges', name: 'Expert Helper', description: 'Completed 10 skill exchanges', xp: 100, icon: '⭐' },
      { badge: '25_exchanges', name: 'Master Helper', description: 'Completed 25 skill exchanges', xp: 250, icon: '🏆' },
      { badge: 'top_rated', name: 'Top Rated', description: 'Achieved 4.5+ rating', xp: 75, icon: '⭐' },
      { badge: 'helper', name: 'Dedicated Helper', description: 'Gave 10 positive reviews', xp: 40, icon: '💝' },
      { badge: 'learner', name: 'Eager Learner', description: 'Received 10 positive reviews', xp: 40, icon: '📚' },
      { badge: 'expert', name: 'Skill Expert', description: 'Verified 5 skills', xp: 60, icon: '🎓' },
      { badge: 'social_butterfly', name: 'Social Butterfly', description: 'Connected with 20 users', xp: 30, icon: '🦋' }
    ];

    const userBadges = achievements.map(a => a.badge);
    const nextAchievements = allAchievements.filter(a => !userBadges.includes(a.badge));

    res.status(200).json({
      success: true,
      data: {
        achievements,
        nextAchievements,
        totalAchievements: userBadges.length,
        totalPossible: allAchievements.length
      }
    });
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const { type = 'xp', limit = 20 } = req.query;

    let orderClause = [['xp', 'DESC'], ['rating', 'DESC']];
    if (type === 'rating') {
      orderClause = [['rating', 'DESC'], ['xp', 'DESC']];
    }

    const leaderboard = await User.findAll({
      attributes: ['id', 'name', 'profilePhoto', 'rating', 'xp', 'category'],
      order: orderClause,
      limit: parseInt(limit, 10),
    });

    let currentUserRank = null;
    if (req.user) {
      const rankField = type === 'rating' ? 'rating' : 'xp';
      const rankValue = req.user[rankField];
      const ahead = await User.count({
        where: { [rankField]: { [Op.gt]: rankValue } },
      });
      currentUserRank = ahead + 1;
    }

    res.status(200).json({
      success: true,
      data: {
        leaderboard,
        currentUserRank,
        type,
      },
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Award achievement
const awardAchievement = async (userId, badge, xp) => {
  try {
    // Check if achievement already exists
    const existingAchievement = await Achievement.findOne({
      where: { userId, badge }
    });

    if (existingAchievement) {
      return { success: false, message: 'Achievement already unlocked' };
    }

    const achievement = await Achievement.create({
      userId,
      badge,
      xp,
      description: getAchievementDescription(badge),
      icon: getAchievementIcon(badge)
    });

    // Update user XP
    await User.increment(
      { xp },
      { where: { id: userId } }
    );

    return { success: true, achievement };
  } catch (error) {
    console.error('Award achievement error:', error);
    return { success: false, error: error.message };
  }
};

// Helper functions
const getAchievementDescription = (badge) => {
  const descriptions = {
    'first_skill': 'Added your first skill',
    'first_exchange': 'Completed your first skill exchange',
    '5_exchanges': 'Completed 5 skill exchanges',
    '10_exchanges': 'Completed 10 skill exchanges',
    '25_exchanges': 'Completed 25 skill exchanges',
    'top_rated': 'Achieved 4.5+ rating',
    'helper': 'Gave 10 positive reviews',
    'learner': 'Received 10 positive reviews',
    'expert': 'Verified 5 skills',
    'social_butterfly': 'Connected with 20 users'
  };
  return descriptions[badge] || 'Achievement unlocked';
};

const getAchievementIcon = (badge) => {
  const icons = {
    'first_skill': '🎯',
    'first_exchange': '🤝',
    '5_exchanges': '🌟',
    '10_exchanges': '⭐',
    '25_exchanges': '🏆',
    'top_rated': '⭐',
    'helper': '💝',
    'learner': '📚',
    'expert': '🎓',
    'social_butterfly': '🦋'
  };
  return icons[badge] || '🏅';
};

module.exports = {
  getUserAchievements,
  getLeaderboard,
  awardAchievement
};

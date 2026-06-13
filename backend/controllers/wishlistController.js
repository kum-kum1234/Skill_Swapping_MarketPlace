const { Wishlist, Skill, User } = require('../models');
const { attachPricingSummary } = require('../utils/levelPlans');

const skillInclude = {
  model: Skill,
  as: 'skill',
  where: { isActive: true, type: 'have' },
  include: [
    {
      model: User,
      as: 'user',
      attributes: ['id', 'name', 'rating', 'xp', 'category', 'bio'],
    },
  ],
};

const getWishlist = async (req, res) => {
  try {
    const items = await Wishlist.findAll({
      where: { userId: req.user.id },
      include: [skillInclude],
      order: [['createdAt', 'DESC']],
    });
    res.status(200).json({
      success: true,
      data: {
        items: items
          .filter((i) => i.skill)
          .map((i) => ({
            id: i.id,
            skillId: i.skillId,
            createdAt: i.createdAt,
            skill: attachPricingSummary(i.skill),
          })),
      },
    });
  } catch (error) {
    console.error('Get wishlist error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

const addToWishlist = async (req, res) => {
  try {
    const { skillId } = req.body;
    const skill = await Skill.findOne({
      where: { id: skillId, isActive: true, type: 'have' },
    });
    if (!skill) {
      return res.status(404).json({ success: false, message: 'Skill not found' });
    }
    const [item] = await Wishlist.findOrCreate({
      where: { userId: req.user.id, skillId },
    });
    res.status(201).json({
      success: true,
      message: 'Added to wishlist',
      data: { item },
    });
  } catch (error) {
    console.error('Add wishlist error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const deleted = await Wishlist.destroy({
      where: { userId: req.user.id, skillId: req.params.skillId },
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Not in wishlist' });
    }
    res.status(200).json({ success: true, message: 'Removed from wishlist' });
  } catch (error) {
    console.error('Remove wishlist error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };

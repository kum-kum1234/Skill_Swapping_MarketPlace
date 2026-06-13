const express = require('express');
const { body, validationResult } = require('express-validator');
const { User } = require('../models');
const authMiddleware = require('../middleware/auth');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/stats', authMiddleware, userController.getStats);

router.put('/availability', authMiddleware, userController.updateAvailability);
router.get('/search', authMiddleware, userController.searchUsers);

router.put(
  '/profile',
  authMiddleware,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('bio').optional().isLength({ max: 1000 }),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array(),
        });
      }

      const user = await User.findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      const { name, bio, category } = req.body;
      if (category !== undefined && Number(category) !== req.user.category) {
        return res.status(403).json({
          success: false,
          message: 'Role changes are not allowed. Contact admin for role updates.',
        });
      }
      const updates = {};
      if (name !== undefined) updates.name = name;
      if (bio !== undefined) updates.bio = bio;

      await user.update(updates);
      await user.reload();

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            bio: user.bio,
            category: user.category,
            rating: user.rating,
            xp: user.xp,
            profilePhoto: user.profilePhoto,
            isEmailVerified: user.isEmailVerified,
            availabilitySchedule: user.availabilitySchedule,
          },
        },
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error',
        error: error.message,
      });
    }
  },
);

router.get('/:id', authMiddleware, userController.getProfile);

module.exports = router;

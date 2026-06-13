const express = require('express');
const { body, validationResult } = require('express-validator');
const skillController = require('../controllers/skillController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateSkill = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Skill name must be between 2 and 100 characters'),
  body('type').isIn(['have', 'want']).withMessage('Type must be have or want'),
  body('category').isIn(['Programming', 'Design', 'Marketing', 'Business', 'Language', 'Music', 'Art', 'Sports', 'Cooking', 'Other']).withMessage('Invalid category'),
  body('level').isIn(['Beginner', 'Intermediate', 'Advanced', 'Expert']).withMessage('Invalid level'),
  body('isSwapAvailable').optional().isBoolean(),
  body('isPaidAvailable').optional().isBoolean(),
  body('price').optional().isFloat({ min: 1 }),
];

// Protected routes
router.post('/add', authMiddleware, validateSkill, (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array()
    });
  } else {
    return skillController.addSkill(req, res);
  }
});

router.get('/user/my', authMiddleware, skillController.getUserSkills);
router.get('/explore', authMiddleware, skillController.exploreSkills);
router.get('/:id', authMiddleware, skillController.getSkillById);
router.delete('/:id', authMiddleware, skillController.deleteSkill);

module.exports = router;

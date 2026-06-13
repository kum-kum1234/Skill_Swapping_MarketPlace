const express = require('express')
const authMiddleware = require('../middleware/auth')
const courseController = require('../controllers/courseController')

const router = express.Router()

// More specific routes first
router.get('/me', authMiddleware, courseController.getMyCourses)
router.get('/demo', authMiddleware, courseController.getDemoCourses)
router.get('/continue', authMiddleware, courseController.getContinueCourses)
router.post('/', authMiddleware, courseController.createCourse)

// General routes
router.get('/', authMiddleware, courseController.getCourses)
router.get('/:id', authMiddleware, courseController.getCourse)

module.exports = router

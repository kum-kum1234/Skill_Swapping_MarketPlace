const { Course, User, CourseEnrollment } = require('../models')
const { Op } = require('sequelize')
const sequelize = require('../config/database')

function validateLevels(levels) {
  if (!Array.isArray(levels)) return false
  return levels.every((level) => {
    if (typeof level !== 'object' || level === null) return false
    if (!level.levelName || typeof level.levelName !== 'string') return false
    if (typeof level.price !== 'number' && typeof level.price !== 'string') return false
    if (!level.duration || typeof level.duration !== 'string') return false
    if (!Array.isArray(level.modules) || !Array.isArray(level.assignments) || !Array.isArray(level.quizzes)) {
      return false
    }
    if (level.resources !== undefined && !Array.isArray(level.resources)) return false
    return true
  })
}

function normalizeLevels(levels) {
  return levels.map((level) => ({
    levelName: level.levelName || 'Beginner',
    price: Number(level.price) || 0,
    duration: level.duration || '',
    modules: Array.isArray(level.modules) ? level.modules.filter(Boolean) : [],
    assignments: Array.isArray(level.assignments) ? level.assignments.filter(Boolean) : [],
    quizzes: Array.isArray(level.quizzes) ? level.quizzes.filter(Boolean) : [],
    resources: Array.isArray(level.resources)
      ? level.resources.map((resource) => ({
          title: resource.title || '',
          videoUrl: resource.videoUrl || '',
          notesUrl: resource.notesUrl || '',
        }))
      : [],
  }))
}

const createCourse = async (req, res) => {
  try {
    const { courseTitle, description, category, levels } = req.body
    if (!courseTitle || typeof courseTitle !== 'string' || !category || typeof category !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Course title and category are required.',
      })
    }

    if (!validateLevels(levels)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course levels structure.',
      })
    }

    const course = await Course.create({
      courseTitle,
      description,
      category,
      tutorId: req.user.id,
      levels: normalizeLevels(levels),
    })

    res.status(201).json({
      success: true,
      message: 'Course created successfully.',
      data: { course },
    })
  } catch (error) {
    console.error('Create course error:', error)
    res.status(500).json({
      success: false,
      message: 'Server error while creating course.',
      error: error.message,
    })
  }
}

const getMyCourses = async (req, res) => {
  try {
    const courses = await Course.findAll({
      where: { tutorId: req.user.id },
      order: [['createdAt', 'DESC']],
    })
    res.status(200).json({ success: true, data: { courses } })
  } catch (error) {
    console.error('Get my courses error:', error)
    res.status(500).json({
      success: false,
      message: 'Server error while fetching tutor courses.',
      error: error.message,
    })
  }
}

const getCourses = async (req, res) => {
  try {
    const { search, category, sortBy } = req.query
    const where = {}
    
    if (category) where.category = category
    if (search) where.courseTitle = { [Op.like]: `%${search}%` }

    // Sorting
    let order = [['createdAt', 'DESC']]

    const courses = await Course.findAll({
      where,
      order,
    })
    
    res.status(200).json({ success: true, data: { courses } })
  } catch (error) {
    console.error('Get courses error:', error)
    res.status(500).json({
      success: false,
      message: 'Server error while fetching courses.',
      error: error.message,
    })
  }
}

const getCourse = async (req, res) => {
  try {
    const course = await Course.findByPk(req.params.id)
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.' })
    }

    res.status(200).json({ success: true, data: { course } })
  } catch (error) {
    console.error('Get course error:', error)
    res.status(500).json({
      success: false,
      message: 'Server error while fetching course.',
      error: error.message,
    })
  }
}

const getDemoCourses = async (req, res) => {
  try {
    const courses = await Course.findAll({
      order: [['createdAt', 'DESC']],
      limit: 10,
    })
    
    res.status(200).json({ success: true, data: { courses } })
  } catch (error) {
    console.error('Get demo courses error:', error)
    res.status(500).json({
      success: false,
      message: 'Server error while fetching demo courses.',
      error: error.message,
    })
  }
}

const getContinueCourses = async (req, res) => {
  try {
    const userId = req.user.id
    
    const courses = await Course.findAll({
      where: { tutorId: userId },
      order: [['createdAt', 'DESC']],
    })
    
    res.status(200).json({ success: true, data: { courses } })
  } catch (error) {
    console.error('Get continue courses error:', error)
    res.status(500).json({
      success: false,
      message: 'Server error while fetching continue courses.',
      error: error.message,
    })
  }
}

module.exports = {
  createCourse,
  getMyCourses,
  getCourses,
  getCourse,
  getDemoCourses,
  getContinueCourses,
}

const { CourseEnrollment, Course, Module, Assignment, Quiz } = require('../models');
const { validationResult } = require('express-validator');
const moment = require('moment');

// Enroll in a course (demo or full)
exports.enrollCourse = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { courseId } = req.params;
    const { enrollmentType = 'demo' } = req.body;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (!course.isPublished) {
      return res.status(400).json({ message: 'Course is not published' });
    }

    // Check if already enrolled
    const existingEnrollment = await CourseEnrollment.findOne({
      where: { userId, courseId },
    });

    if (existingEnrollment) {
      return res.status(400).json({ message: 'Already enrolled in this course' });
    }

    // Calculate demo expiration
    const demoExpiresAt = enrollmentType === 'demo' 
      ? moment().add(course.demoAccessDays || 5, 'days').toDate()
      : null;

    const enrollment = await CourseEnrollment.create({
      userId,
      courseId,
      enrollmentType,
      status: 'active',
      demoExpiresAt,
      progress: {},
      overallProgress: 0,
    });

    res.status(201).json(enrollment);
  } catch (error) {
    console.error('Error enrolling in course:', error);
    res.status(500).json({ message: 'Error enrolling in course' });
  }
};

// Get user's enrollments
exports.getUserEnrollments = async (req, res) => {
  try {
    const userId = req.user.id;

    const enrollments = await CourseEnrollment.findAll({
      where: { userId },
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: require('../models').User,
              as: 'tutor',
              attributes: ['id', 'name', 'email'],
            },
          ],
        },
      ],
      order: [['enrolledAt', 'DESC']],
    });

    res.json(enrollments);
  } catch (error) {
    console.error('Error fetching enrollments:', error);
    res.status(500).json({ message: 'Error fetching enrollments' });
  }
};

// Get enrollment details
exports.getEnrollmentDetails = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const userId = req.user.id;

    const enrollment = await CourseEnrollment.findByPk(enrollmentId, {
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: Module,
              as: 'modules',
              order: [['order', 'ASC']],
            },
            {
              model: Assignment,
              as: 'assignments',
            },
            {
              model: Quiz,
              as: 'quizzes',
            },
            {
              model: require('../models').User,
              as: 'tutor',
              attributes: ['id', 'name', 'email'],
            },
          ],
        },
      ],
    });

    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    if (enrollment.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Check if demo has expired
    let isDemoExpired = false;
    if (enrollment.enrollmentType === 'demo' && enrollment.demoExpiresAt) {
      isDemoExpired = moment().isAfter(enrollment.demoExpiresAt);
    }

    res.json({
      ...enrollment.toJSON(),
      isDemoExpired,
    });
  } catch (error) {
    console.error('Error fetching enrollment details:', error);
    res.status(500).json({ message: 'Error fetching enrollment details' });
  }
};

// Upgrade from demo to full enrollment
exports.upgradeEnrollment = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const userId = req.user.id;

    const enrollment = await CourseEnrollment.findByPk(enrollmentId);
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    if (enrollment.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (enrollment.enrollmentType === 'full') {
      return res.status(400).json({ message: 'Already a full enrollment' });
    }

    await enrollment.update({
      enrollmentType: 'full',
      demoExpiresAt: null,
    });

    res.json(enrollment);
  } catch (error) {
    console.error('Error upgrading enrollment:', error);
    res.status(500).json({ message: 'Error upgrading enrollment' });
  }
};

// Update progress
exports.updateProgress = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { enrollmentId } = req.params;
    const { moduleId, assignmentId, quizId, completed } = req.body;
    const userId = req.user.id;

    const enrollment = await CourseEnrollment.findByPk(enrollmentId);
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    if (enrollment.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const progress = enrollment.progress || {};

    if (moduleId) {
      progress.modules = progress.modules || {};
      progress.modules[moduleId] = { completed, completedAt: completed ? new Date() : null };
    }

    if (assignmentId) {
      progress.assignments = progress.assignments || {};
      progress.assignments[assignmentId] = { completed, completedAt: completed ? new Date() : null };
    }

    if (quizId) {
      progress.quizzes = progress.quizzes || {};
      progress.quizzes[quizId] = { completed, completedAt: completed ? new Date() : null };
    }

    // Calculate overall progress
    const course = await Course.findByPk(enrollment.courseId, {
      include: [
        { model: Module, as: 'modules' },
        { model: Assignment, as: 'assignments' },
        { model: Quiz, as: 'quizzes' },
      ],
    });

    const totalItems = course.modules.length + course.assignments.length + course.quizzes.length;
    const completedItems = 
      (progress.modules ? Object.values(progress.modules).filter(m => m.completed).length : 0) +
      (progress.assignments ? Object.values(progress.assignments).filter(a => a.completed).length : 0) +
      (progress.quizzes ? Object.values(progress.quizzes).filter(q => q.completed).length : 0);

    const overallProgress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    await enrollment.update({
      progress,
      overallProgress,
    });

    // Mark as completed if 100%
    if (overallProgress === 100 && enrollment.status !== 'completed') {
      await enrollment.update({
        status: 'completed',
        completedAt: new Date(),
      });
    }

    res.json(enrollment);
  } catch (error) {
    console.error('Error updating progress:', error);
    res.status(500).json({ message: 'Error updating progress' });
  }
};

// Get accessible modules (with demo locking)
exports.getAccessibleModules = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const userId = req.user.id;

    const enrollment = await CourseEnrollment.findByPk(enrollmentId, {
      include: [
        {
          model: Course,
          as: 'course',
          include: [
            {
              model: Module,
              as: 'modules',
              order: [['order', 'ASC']],
            },
          ],
        },
      ],
    });

    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    if (enrollment.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const modules = enrollment.course.modules;
    const progress = enrollment.progress || {};
    const moduleProgress = progress.modules || {};

    // Check if demo has expired
    const isDemoExpired = enrollment.enrollmentType === 'demo' && 
      enrollment.demoExpiresAt && 
      moment().isAfter(enrollment.demoExpiresAt);

    // For demo users, only allow first module or completed previous modules
    const accessibleModules = modules.map((module, index) => {
      let isAccessible = true;

      if (enrollment.enrollmentType === 'demo' && !isDemoExpired) {
        // First module is always accessible
        if (index === 0) {
          isAccessible = true;
        } else {
          // Check if previous module is completed
          const prevModule = modules[index - 1];
          const prevProgress = moduleProgress[prevModule.id];
          isAccessible = prevProgress && prevProgress.completed;
        }
      } else if (isDemoExpired) {
        isAccessible = false;
      }

      return {
        ...module.toJSON(),
        isAccessible,
        isCompleted: moduleProgress[module.id]?.completed || false,
      };
    });

    res.json({
      modules: accessibleModules,
      isDemoExpired,
      enrollmentType: enrollment.enrollmentType,
    });
  } catch (error) {
    console.error('Error fetching accessible modules:', error);
    res.status(500).json({ message: 'Error fetching accessible modules' });
  }
};

// Cancel enrollment
exports.cancelEnrollment = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const userId = req.user.id;

    const enrollment = await CourseEnrollment.findByPk(enrollmentId);
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    if (enrollment.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await enrollment.update({
      status: 'cancelled',
    });

    res.json({ message: 'Enrollment cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling enrollment:', error);
    res.status(500).json({ message: 'Error cancelling enrollment' });
  }
};

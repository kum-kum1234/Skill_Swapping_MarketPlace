const { Assignment, AssignmentSubmission, Course, Module } = require('../models');
const { validationResult } = require('express-validator');

// Get all assignments for a course
exports.getCourseAssignments = async (req, res) => {
  try {
    const { courseId } = req.params;

    const assignments = await Assignment.findAll({
      where: { courseId },
      include: [
        {
          model: Module,
          as: 'module',
        },
      ],
      order: [['order', 'ASC']],
    });

    res.json(assignments);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    res.status(500).json({ message: 'Error fetching assignments' });
  }
};

// Get a single assignment
exports.getAssignmentById = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const userId = req.user.id;

    const assignment = await Assignment.findByPk(assignmentId, {
      include: [
        {
          model: Course,
          as: 'course',
        },
        {
          model: Module,
          as: 'module',
        },
      ],
    });

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Check if user has submitted this assignment
    const submission = await AssignmentSubmission.findOne({
      where: { assignmentId, userId },
    });

    res.json({
      ...assignment.toJSON(),
      userSubmission: submission,
    });
  } catch (error) {
    console.error('Error fetching assignment:', error);
    res.status(500).json({ message: 'Error fetching assignment' });
  }
};

// Create a new assignment (tutor only)
exports.createAssignment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { courseId, moduleId, title, description, instructions, dueDate, maxPoints, attachmentUrl, submissionType, isPublished, order } = req.body;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can create assignments' });
    }

    const assignment = await Assignment.create({
      courseId,
      moduleId,
      title,
      description,
      instructions,
      dueDate,
      maxPoints: maxPoints || 100,
      attachmentUrl,
      submissionType: submissionType || 'file',
      isPublished: isPublished || false,
      order: order || 0,
    });

    res.status(201).json(assignment);
  } catch (error) {
    console.error('Error creating assignment:', error);
    res.status(500).json({ message: 'Error creating assignment' });
  }
};

// Update an assignment (tutor only)
exports.updateAssignment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { assignmentId } = req.params;
    const userId = req.user.id;

    const assignment = await Assignment.findByPk(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const course = await Course.findByPk(assignment.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can update assignments' });
    }

    const { title, description, instructions, dueDate, maxPoints, attachmentUrl, submissionType, isPublished, order } = req.body;

    await assignment.update({
      title: title || assignment.title,
      description: description !== undefined ? description : assignment.description,
      instructions: instructions !== undefined ? instructions : assignment.instructions,
      dueDate: dueDate !== undefined ? dueDate : assignment.dueDate,
      maxPoints: maxPoints !== undefined ? maxPoints : assignment.maxPoints,
      attachmentUrl: attachmentUrl !== undefined ? attachmentUrl : assignment.attachmentUrl,
      submissionType: submissionType || assignment.submissionType,
      isPublished: isPublished !== undefined ? isPublished : assignment.isPublished,
      order: order !== undefined ? order : assignment.order,
    });

    res.json(assignment);
  } catch (error) {
    console.error('Error updating assignment:', error);
    res.status(500).json({ message: 'Error updating assignment' });
  }
};

// Delete an assignment (tutor only)
exports.deleteAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const userId = req.user.id;

    const assignment = await Assignment.findByPk(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const course = await Course.findByPk(assignment.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can delete assignments' });
    }

    await assignment.destroy();

    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    res.status(500).json({ message: 'Error deleting assignment' });
  }
};

// Submit an assignment (learner)
exports.submitAssignment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { assignmentId } = req.params;
    const { submissionText, submissionUrl, submissionLink } = req.body;
    const userId = req.user.id;

    const assignment = await Assignment.findByPk(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Check if already submitted
    const existingSubmission = await AssignmentSubmission.findOne({
      where: { assignmentId, userId },
    });

    if (existingSubmission) {
      return res.status(400).json({ message: 'Assignment already submitted' });
    }

    const submission = await AssignmentSubmission.create({
      assignmentId,
      userId,
      courseId: assignment.courseId,
      submissionText,
      submissionUrl,
      submissionLink,
      status: 'submitted',
    });

    res.status(201).json(submission);
  } catch (error) {
    console.error('Error submitting assignment:', error);
    res.status(500).json({ message: 'Error submitting assignment' });
  }
};

// Get all submissions for an assignment (tutor only)
exports.getAssignmentSubmissions = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const userId = req.user.id;

    const assignment = await Assignment.findByPk(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const course = await Course.findByPk(assignment.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can view submissions' });
    }

    const submissions = await AssignmentSubmission.findAll({
      where: { assignmentId },
      include: [
        {
          model: require('../models').User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
        },
      ],
    });

    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ message: 'Error fetching submissions' });
  }
};

// Grade a submission (tutor only)
exports.gradeSubmission = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { submissionId } = req.params;
    const { grade, feedback } = req.body;
    const userId = req.user.id;

    const submission = await AssignmentSubmission.findByPk(submissionId);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    const assignment = await Assignment.findByPk(submission.assignmentId);
    const course = await Course.findByPk(assignment.courseId);

    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can grade submissions' });
    }

    await submission.update({
      grade,
      feedback,
      gradedAt: new Date(),
      gradedBy: userId,
      status: 'graded',
    });

    res.json(submission);
  } catch (error) {
    console.error('Error grading submission:', error);
    res.status(500).json({ message: 'Error grading submission' });
  }
};

// Get user's submissions for a course
exports.getUserSubmissions = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const submissions = await AssignmentSubmission.findAll({
      where: { courseId, userId },
      include: [
        {
          model: Assignment,
          as: 'assignment',
        },
      ],
    });

    res.json(submissions);
  } catch (error) {
    console.error('Error fetching user submissions:', error);
    res.status(500).json({ message: 'Error fetching user submissions' });
  }
};

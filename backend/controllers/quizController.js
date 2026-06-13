const { Quiz, QuizAttempt, Course, Module } = require('../models');
const { validationResult } = require('express-validator');

// Get all quizzes for a course
exports.getCourseQuizzes = async (req, res) => {
  try {
    const { courseId } = req.params;

    const quizzes = await Quiz.findAll({
      where: { courseId },
      include: [
        {
          model: Module,
          as: 'module',
        },
      ],
      order: [['order', 'ASC']],
    });

    res.json(quizzes);
  } catch (error) {
    console.error('Error fetching quizzes:', error);
    res.status(500).json({ message: 'Error fetching quizzes' });
  }
};

// Get a single quiz (without answers for learners)
exports.getQuizById = async (req, res) => {
  try {
    const { quizId } = req.params;
    const userId = req.user.id;

    const quiz = await Quiz.findByPk(quizId, {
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

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // Get user's attempts
    const attempts = await QuizAttempt.findAll({
      where: { quizId, userId },
      order: [['attemptNumber', 'DESC']],
    });

    // Remove correct answers from questions for learners
    const questionsWithoutAnswers = quiz.questions.map(q => ({
      ...q,
      correctAnswer: undefined,
    }));

    res.json({
      ...quiz.toJSON(),
      questions: questionsWithoutAnswers,
      userAttempts: attempts,
      remainingAttempts: quiz.maxAttempts - attempts.length,
    });
  } catch (error) {
    console.error('Error fetching quiz:', error);
    res.status(500).json({ message: 'Error fetching quiz' });
  }
};

// Create a new quiz (tutor only)
exports.createQuiz = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { courseId, moduleId, title, description, questions, timeLimit, passingScore, maxAttempts, isPublished, order } = req.body;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can create quizzes' });
    }

    const quiz = await Quiz.create({
      courseId,
      moduleId,
      title,
      description,
      questions: questions || [],
      timeLimit,
      passingScore: passingScore || 60,
      maxAttempts: maxAttempts || 3,
      isPublished: isPublished || false,
      order: order || 0,
    });

    res.status(201).json(quiz);
  } catch (error) {
    console.error('Error creating quiz:', error);
    res.status(500).json({ message: 'Error creating quiz' });
  }
};

// Update a quiz (tutor only)
exports.updateQuiz = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { quizId } = req.params;
    const userId = req.user.id;

    const quiz = await Quiz.findByPk(quizId);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    const course = await Course.findByPk(quiz.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can update quizzes' });
    }

    const { title, description, questions, timeLimit, passingScore, maxAttempts, isPublished, order } = req.body;

    await quiz.update({
      title: title || quiz.title,
      description: description !== undefined ? description : quiz.description,
      questions: questions !== undefined ? questions : quiz.questions,
      timeLimit: timeLimit !== undefined ? timeLimit : quiz.timeLimit,
      passingScore: passingScore !== undefined ? passingScore : quiz.passingScore,
      maxAttempts: maxAttempts !== undefined ? maxAttempts : quiz.maxAttempts,
      isPublished: isPublished !== undefined ? isPublished : quiz.isPublished,
      order: order !== undefined ? order : quiz.order,
    });

    res.json(quiz);
  } catch (error) {
    console.error('Error updating quiz:', error);
    res.status(500).json({ message: 'Error updating quiz' });
  }
};

// Delete a quiz (tutor only)
exports.deleteQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const userId = req.user.id;

    const quiz = await Quiz.findByPk(quizId);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    const course = await Course.findByPk(quiz.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can delete quizzes' });
    }

    await quiz.destroy();

    res.json({ message: 'Quiz deleted successfully' });
  } catch (error) {
    console.error('Error deleting quiz:', error);
    res.status(500).json({ message: 'Error deleting quiz' });
  }
};

// Start a quiz attempt (learner)
exports.startQuizAttempt = async (req, res) => {
  try {
    const { quizId } = req.params;
    const userId = req.user.id;

    const quiz = await Quiz.findByPk(quizId);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // Check if user has exceeded max attempts
    const existingAttempts = await QuizAttempt.count({
      where: { quizId, userId },
    });

    if (existingAttempts >= quiz.maxAttempts) {
      return res.status(400).json({ message: 'Maximum attempts exceeded' });
    }

    const attempt = await QuizAttempt.create({
      quizId,
      userId,
      courseId: quiz.courseId,
      attemptNumber: existingAttempts + 1,
      answers: [],
      startedAt: new Date(),
    });

    res.status(201).json(attempt);
  } catch (error) {
    console.error('Error starting quiz attempt:', error);
    res.status(500).json({ message: 'Error starting quiz attempt' });
  }
};

// Submit a quiz attempt (learner)
exports.submitQuizAttempt = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { attemptId } = req.params;
    const { answers, timeTaken } = req.body;
    const userId = req.user.id;

    const attempt = await QuizAttempt.findByPk(attemptId, {
      include: [
        {
          model: Quiz,
          as: 'quiz',
        },
      ],
    });

    if (!attempt) {
      return res.status(404).json({ message: 'Attempt not found' });
    }

    if (attempt.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (attempt.completedAt) {
      return res.status(400).json({ message: 'Attempt already completed' });
    }

    // Calculate score
    let correctCount = 0;
    const quiz = attempt.quiz;
    const totalQuestions = quiz.questions.length;

    quiz.questions.forEach((question, index) => {
      const userAnswer = answers[index];
      if (userAnswer === question.correctAnswer) {
        correctCount++;
      }
    });

    const score = correctCount;
    const percentage = (correctCount / totalQuestions) * 100;
    const passed = percentage >= quiz.passingScore;

    await attempt.update({
      answers,
      score,
      percentage,
      passed,
      timeTaken,
      completedAt: new Date(),
    });

    res.json(attempt);
  } catch (error) {
    console.error('Error submitting quiz attempt:', error);
    res.status(500).json({ message: 'Error submitting quiz attempt' });
  }
};

// Get quiz attempts for a user
exports.getUserQuizAttempts = async (req, res) => {
  try {
    const { quizId } = req.params;
    const userId = req.user.id;

    const attempts = await QuizAttempt.findAll({
      where: { quizId, userId },
      include: [
        {
          model: Quiz,
          as: 'quiz',
        },
      ],
      order: [['attemptNumber', 'DESC']],
    });

    res.json(attempts);
  } catch (error) {
    console.error('Error fetching quiz attempts:', error);
    res.status(500).json({ message: 'Error fetching quiz attempts' });
  }
};

// Get all attempts for a quiz (tutor only)
exports.getQuizAllAttempts = async (req, res) => {
  try {
    const { quizId } = req.params;
    const userId = req.user.id;

    const quiz = await Quiz.findByPk(quizId);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    const course = await Course.findByPk(quiz.courseId);
    if (course.tutorId !== userId) {
      return res.status(403).json({ message: 'Only course tutor can view all attempts' });
    }

    const attempts = await QuizAttempt.findAll({
      where: { quizId },
      include: [
        {
          model: require('../models').User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
        },
      ],
      order: [['attemptNumber', 'DESC']],
    });

    res.json(attempts);
  } catch (error) {
    console.error('Error fetching quiz attempts:', error);
    res.status(500).json({ message: 'Error fetching quiz attempts' });
  }
};

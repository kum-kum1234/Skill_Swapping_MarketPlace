const sequelize = require('../config/database');
const User = require('./User');
const Skill = require('./Skill');
const Course = require('./Course');
const Request = require('./Request');
const Message = require('./Message');
const Review = require('./Review');
const Achievement = require('./Achievement');
const PaidBooking = require('./PaidBooking');
const Wishlist = require('./Wishlist');
const Certificate = require('./Certificate');
const Module = require('./Module');
const Assignment = require('./Assignment');
const Quiz = require('./Quiz');
const CourseEnrollment = require('./CourseEnrollment');
const AssignmentSubmission = require('./AssignmentSubmission');
const QuizAttempt = require('./QuizAttempt');

// Define associations
User.hasMany(Skill, { foreignKey: 'userId', as: 'skills' });
Skill.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Request, { foreignKey: 'senderId', as: 'sentRequests' });
User.hasMany(Request, { foreignKey: 'receiverId', as: 'receivedRequests' });
Request.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Request.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

Request.hasMany(Message, { foreignKey: 'requestId', as: 'messages' });
Message.belongsTo(Request, { foreignKey: 'requestId', as: 'request' });

User.hasMany(Review, { foreignKey: 'reviewerId', as: 'givenReviews' });
User.hasMany(Review, { foreignKey: 'receiverId', as: 'receivedReviews' });
Review.belongsTo(User, { foreignKey: 'reviewerId', as: 'reviewer' });
Review.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

Request.hasMany(Review, { foreignKey: 'requestId', as: 'reviews' });
Review.belongsTo(Request, { foreignKey: 'requestId', as: 'request' });

User.hasMany(Achievement, { foreignKey: 'userId', as: 'achievements' });
Achievement.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(PaidBooking, { foreignKey: 'learnerId', as: 'learnerBookings' });
User.hasMany(PaidBooking, { foreignKey: 'teacherId', as: 'teacherBookings' });
PaidBooking.belongsTo(User, { foreignKey: 'learnerId', as: 'learner' });
PaidBooking.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' });
PaidBooking.belongsTo(Skill, { foreignKey: 'skillId', as: 'skill' });
Skill.hasMany(PaidBooking, { foreignKey: 'skillId', as: 'paidBookings' });

User.hasMany(Course, { foreignKey: 'tutorId', as: 'courses' });
Course.belongsTo(User, { foreignKey: 'tutorId', as: 'tutor' });

User.hasMany(Wishlist, { foreignKey: 'userId', as: 'wishlistItems' });
Wishlist.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Wishlist.belongsTo(Skill, { foreignKey: 'skillId', as: 'skill' });

User.hasMany(Certificate, { foreignKey: 'userId', as: 'certificates' });
Certificate.belongsTo(User, { foreignKey: 'userId', as: 'user' });

PaidBooking.hasMany(Review, { foreignKey: 'bookingId', as: 'reviews' });
Review.belongsTo(PaidBooking, { foreignKey: 'bookingId', as: 'booking' });

PaidBooking.hasMany(Message, { foreignKey: 'bookingId', as: 'messages' });
Message.belongsTo(PaidBooking, { foreignKey: 'bookingId', as: 'booking' });

// Course-related associations
Course.hasMany(Module, { foreignKey: 'courseId', as: 'modules' });
Module.belongsTo(Course, { foreignKey: 'courseId', as: 'course' });

Course.hasMany(Assignment, { foreignKey: 'courseId', as: 'assignments' });
Assignment.belongsTo(Course, { foreignKey: 'courseId', as: 'course' });

Course.hasMany(Quiz, { foreignKey: 'courseId', as: 'quizzes' });
Quiz.belongsTo(Course, { foreignKey: 'courseId', as: 'course' });

Module.hasMany(Assignment, { foreignKey: 'moduleId', as: 'assignments' });
Assignment.belongsTo(Module, { foreignKey: 'moduleId', as: 'module' });

Module.hasMany(Quiz, { foreignKey: 'moduleId', as: 'quizzes' });
Quiz.belongsTo(Module, { foreignKey: 'moduleId', as: 'module' });

// Enrollment associations
User.hasMany(CourseEnrollment, { foreignKey: 'userId', as: 'enrollments' });
CourseEnrollment.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Course.hasMany(CourseEnrollment, { foreignKey: 'courseId', as: 'enrollments' });
CourseEnrollment.belongsTo(Course, { foreignKey: 'courseId', as: 'course' });

// Assignment submission associations
Assignment.hasMany(AssignmentSubmission, { foreignKey: 'assignmentId', as: 'submissions' });
AssignmentSubmission.belongsTo(Assignment, { foreignKey: 'assignmentId', as: 'assignment' });

User.hasMany(AssignmentSubmission, { foreignKey: 'userId', as: 'assignmentSubmissions' });
AssignmentSubmission.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Course.hasMany(AssignmentSubmission, { foreignKey: 'courseId', as: 'assignmentSubmissions' });
AssignmentSubmission.belongsTo(Course, { foreignKey: 'courseId', as: 'course' });

// Quiz attempt associations
Quiz.hasMany(QuizAttempt, { foreignKey: 'quizId', as: 'attempts' });
QuizAttempt.belongsTo(Quiz, { foreignKey: 'quizId', as: 'quiz' });

User.hasMany(QuizAttempt, { foreignKey: 'userId', as: 'quizAttempts' });
QuizAttempt.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Course.hasMany(QuizAttempt, { foreignKey: 'courseId', as: 'quizAttempts' });
QuizAttempt.belongsTo(Course, { foreignKey: 'courseId', as: 'course' });

module.exports = {
  sequelize,
  User,
  Skill,
  Course,
  Request,
  Message,
  Review,
  Achievement,
  PaidBooking,
  Wishlist,
  Certificate,
  Module,
  Assignment,
  Quiz,
  CourseEnrollment,
  AssignmentSubmission,
  QuizAttempt,
};

const Joi = require('joi');

// User validation schemas
const userRegistrationSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  bio: Joi.string().max(500).optional(),
  age: Joi.number().integer().min(13).max(100).optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  phone: Joi.string().pattern(/^[+]?[\d\s-()]+$/).optional()
});

const userLoginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const userUpdateSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  bio: Joi.string().max(500).optional(),
  age: Joi.number().integer().min(13).max(100).optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  phone: Joi.string().pattern(/^[+]?[\d\s-()]+$/).optional(),
  category: Joi.number().valid(1, 2, 3).optional()
});

// Skill validation schemas
const skillSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().max(1000).optional(),
  category: Joi.string().valid('Programming', 'Design', 'Marketing', 'Business', 'Language', 'Music', 'Art', 'Sports', 'Cooking', 'Other').required(),
  level: Joi.string().valid('Beginner', 'Intermediate', 'Advanced', 'Expert').required()
});

const userSkillSchema = Joi.object({
  skillId: Joi.string().uuid().required(),
  type: Joi.string().valid('have', 'want').required(),
  proficiencyLevel: Joi.string().valid('Beginner', 'Intermediate', 'Advanced', 'Expert').optional(),
  yearsOfExperience: Joi.number().integer().min(0).max(50).optional()
});

// Request validation schemas
const requestSchema = Joi.object({
  receiverId: Joi.string().uuid().required(),
  skillId: Joi.string().uuid().required(),
  type: Joi.string().valid('free', 'paid').required(),
  message: Joi.string().max(1000).optional(),
  schedule: Joi.date().optional(),
  duration: Joi.number().integer().min(15).max(480).optional(),
  price: Joi.number().min(0).optional(),
  location: Joi.string().max(200).optional(),
  isOnline: Joi.boolean().optional()
});

// Payment validation schemas
const paymentOrderSchema = Joi.object({
  requestId: Joi.string().uuid().required(),
  paymentMethod: Joi.string().valid('razorpay', 'stripe').required(),
  amount: Joi.number().min(0).optional()
});

const paymentVerificationSchema = Joi.object({
  paymentId: Joi.string().required(),
  paymentMethod: Joi.string().valid('razorpay', 'stripe').required(),
  signature: Joi.string().optional(),
  orderId: Joi.string().optional()
});

// Review validation schemas
const reviewSchema = Joi.object({
  requestId: Joi.string().uuid().required(),
  rating: Joi.number().min(0.5).max(5).required(),
  comment: Joi.string().min(10).max(1000).optional(),
  aspects: Joi.object().optional()
});

// Validation middleware factory
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      });
    }
    next();
  };
};

module.exports = {
  userRegistrationSchema,
  userLoginSchema,
  userUpdateSchema,
  skillSchema,
  userSkillSchema,
  requestSchema,
  paymentOrderSchema,
  paymentVerificationSchema,
  reviewSchema,
  validate
};

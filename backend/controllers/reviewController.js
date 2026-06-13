const { Review, User, Request, PaidBooking } = require('../models');
const { Op } = require('sequelize');
const { validationResult } = require('express-validator');

// Create review
const createReview = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { requestId, bookingId, rating, comment, aspects } = req.body;
    const reviewerId = req.user.id;

    if (!requestId && !bookingId) {
      return res.status(400).json({
        success: false,
        message: 'Provide requestId (swap) or bookingId (paid session)',
      });
    }

    let receiverId;
    let reviewPayload = { reviewerId, rating, comment, aspects: aspects || {} };

    if (bookingId) {
      const booking = await PaidBooking.findByPk(bookingId);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
      }
      if (booking.status !== 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Can only review completed paid sessions',
        });
      }
      if (booking.learnerId !== reviewerId && booking.teacherId !== reviewerId) {
        return res.status(403).json({
          success: false,
          message: 'You can only review sessions you participated in',
        });
      }
      receiverId = booking.learnerId === reviewerId ? booking.teacherId : booking.learnerId;
      const existing = await Review.findOne({ where: { reviewerId, bookingId } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'You already reviewed this session' });
      }
      reviewPayload = { ...reviewPayload, bookingId, requestId: null, receiverId };
    } else {
      const request = await Request.findByPk(requestId);
      if (!request) {
        return res.status(404).json({ success: false, message: 'Request not found' });
      }
      if (request.status !== 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Can only review completed requests',
        });
      }
      if (request.senderId !== reviewerId && request.receiverId !== reviewerId) {
        return res.status(403).json({
          success: false,
          message: 'You can only review requests you participated in',
        });
      }
      receiverId = request.senderId === reviewerId ? request.receiverId : request.senderId;
      const existing = await Review.findOne({ where: { reviewerId, requestId } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'You have already reviewed this request' });
      }
      reviewPayload = { ...reviewPayload, requestId, bookingId: null, receiverId };
    }

    const review = await Review.create(reviewPayload);

    // Update receiver's average rating
    const receiverReviews = await Review.findAll({
      where: { receiverId }
    });

    const averageRating = receiverReviews.reduce((sum, review) => sum + parseFloat(review.rating), 0) / receiverReviews.length;

    await User.update(
      { rating: averageRating },
      { where: { id: receiverId } }
    );

    // Award achievements based on reviews
    const { awardAchievement } = require('./gamificationController');
    
    // Check for top rated achievement
    if (averageRating >= 4.5) {
      await awardAchievement(receiverId, 'top_rated', 75);
    }

    // Check for helper/learner achievements
    const positiveReviewsCount = await Review.count({
      where: {
        receiverId,
        rating: { [Op.gte]: 4.0 },
      },
    });

    if (positiveReviewsCount >= 10) {
      await awardAchievement(receiverId, positiveReviewsCount >= 10 ? 'helper' : 'learner', 40);
    }

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: { review }
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get user reviews
const getUserReviews = async (req, res) => {
  try {
    const { type = 'received', page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    const offset = (page - 1) * limit;

    let whereClause = {};

    if (type === 'given') {
      whereClause.reviewerId = userId;
    } else {
      whereClause.receiverId = userId;
    }

    const reviews = await Review.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: type === 'given' ? 'receiver' : 'reviewer',
          attributes: ['id', 'name', 'profilePhoto']
        },
        {
          model: Request,
          as: 'request',
          attributes: ['id', 'skill', 'status'],
        },
      ],
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json({
      success: true,
      data: {
        reviews: reviews.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: reviews.count,
          pages: Math.ceil(reviews.count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Get request reviews
const getRequestReviews = async (req, res) => {
  try {
    const { requestId } = req.params;

    const reviews = await Review.findAll({
      where: { requestId },
      include: [
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'name', 'profilePhoto', 'rating']
        },
        {
          model: User,
          as: 'receiver',
          attributes: ['id', 'name', 'profilePhoto', 'rating']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json({
      success: true,
      data: { reviews }
    });
  } catch (error) {
    console.error('Get request reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// Mark review as helpful
const markHelpful = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const review = await Review.findByPk(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Increment helpful count
    await review.increment('helpfulCount');

    res.status(200).json({
      success: true,
      message: 'Review marked as helpful'
    });
  } catch (error) {
    console.error('Mark helpful error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  createReview,
  getUserReviews,
  getRequestReviews,
  markHelpful
};

const express = require('express');
const { body, validationResult } = require('express-validator');
const requestController = require('../controllers/requestController');
const sessionController = require('../controllers/sessionController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateRequest = [
  body('receiverId').isUUID().withMessage('Invalid receiver ID'),
  body('skillId').trim().notEmpty().withMessage('Skill is required'),
  body('message').optional().trim().isLength({ max: 1000 }).withMessage('Message must not exceed 1000 characters')
];

// Routes
router.post('/', authMiddleware, validateRequest, (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation errors',
      errors: errors.array()
    });
  } else {
    return requestController.sendRequest(req, res);
  }
});

router.get('/notifications', authMiddleware, requestController.getPendingIncomingCount);
router.get('/:id', authMiddleware, requestController.getRequestById);
router.get('/', authMiddleware, requestController.getRequests);
router.put('/approve/:id', authMiddleware, requestController.approveRequest);
router.put('/reject/:id', authMiddleware, requestController.rejectRequest);
router.put('/complete/:id', authMiddleware, requestController.completeRequest);
router.put('/schedule/:id', authMiddleware, sessionController.scheduleRequest);
router.put('/recording-mode/:id', authMiddleware, sessionController.useRecordingForRequest);
router.post('/recording/:id', authMiddleware, sessionController.uploadRequestRecording);

module.exports = router;

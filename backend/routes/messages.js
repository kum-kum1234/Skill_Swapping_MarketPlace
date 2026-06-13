const express = require('express');
const messageController = require('../controllers/messageController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.get('/contacts', authMiddleware, messageController.getContacts);
router.get('/:partnerId', authMiddleware, messageController.getConversation);
router.post('/', authMiddleware, messageController.sendMessage);

module.exports = router;

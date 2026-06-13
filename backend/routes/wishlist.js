const express = require('express');
const authMiddleware = require('../middleware/auth');
const wishlistController = require('../controllers/wishlistController');

const router = express.Router();

router.get('/', authMiddleware, wishlistController.getWishlist);
router.post('/', authMiddleware, wishlistController.addToWishlist);
router.delete('/:skillId', authMiddleware, wishlistController.removeFromWishlist);

module.exports = router;

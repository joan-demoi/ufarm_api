const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const { checkSubscriptionLimit } = require('../middleware/rateLimitMiddleware');

// Only authorized users within their subscription limits can access this [2]
router.post('/chat', protect, checkSubscriptionLimit, aiController.getAgronomicAdvice);

module.exports = router;
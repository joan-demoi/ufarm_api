const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.get('/profile', protect, userController.getProfile);
router.put('/profile', protect, userController.updateProfile);
router.post('/request-otp', protect, userController.requestOTP);
router.post('/change-password', protect, userController.changePassword);
router.get('/subscription', protect, userController.getSubscription);

module.exports = router;
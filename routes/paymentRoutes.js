const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.get('/plans', paymentController.getPlans);
router.post('/initiate', protect, paymentController.initiatePayment);
router.post('/confirm', protect, paymentController.confirmPayment);

module.exports = router;
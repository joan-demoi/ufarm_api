const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

// The endpoint for initiating payments as defined in the architecture [4]
router.post('/initiate', protect, paymentController.initiatePayment);

module.exports = router;
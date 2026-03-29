const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.get('/usage', protect, aiController.getUsage);
router.post('/chat', protect, aiController.chat);
router.post('/analyse-image', protect, aiController.analyseImage);
router.post('/generate-calendar', protect, aiController.generateCalendarTasks);

module.exports = router;
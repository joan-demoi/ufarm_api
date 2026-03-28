const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendarController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, calendarController.getTasks);
router.post('/add', protect, calendarController.addTask);
router.put('/complete/:id', protect, calendarController.completeTask);
router.delete('/delete/:id', protect, calendarController.deleteTask);

module.exports = router;

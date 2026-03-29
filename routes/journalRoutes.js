const express = require('express');
const router = express.Router();
const journalController = require('../controllers/journalController');
const { protect } = require('../middleware/authMiddleware');

router.get('/entries', protect, journalController.getEntries);
router.post('/entry', protect, journalController.createEntry);
router.delete('/entry/:id', protect, journalController.deleteEntry);
router.get('/report', protect, journalController.getReport);

module.exports = router;
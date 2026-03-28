const express = require('express');
const router = express.Router();
const journalController = require('../controllers/journalController');
const { protect } = require('../middleware/authMiddleware');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

router.post('/entry', protect, upload.single('media'), journalController.createEntry);
router.get('/entries', protect, journalController.getEntries);
router.get('/report', protect, journalController.generateReport);

module.exports = router;

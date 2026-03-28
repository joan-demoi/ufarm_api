const express = require('express');
const router = express.Router();
const weatherController = require('../controllers/weatherController');

// Weather endpoints are public (no authentication needed)
router.get('/current', weatherController.getCurrentWeather);
router.get('/recommendation', weatherController.getPlantingRecommendation);

module.exports = router;

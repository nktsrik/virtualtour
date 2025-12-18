const express = require('express');
const router = express.Router();
const visitHistoryController = require('../controllers/visitHistoryController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require authentication
router.use(authMiddleware.authenticate);

router.get('/', visitHistoryController.getMyHistory);
router.get('/locations', visitHistoryController.getVisitedLocations);
router.post('/', visitHistoryController.recordVisit);
router.delete('/', visitHistoryController.clearHistory);

module.exports = router;
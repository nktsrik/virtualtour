const express = require('express');
const router = express.Router();
const hotspotController = require('../controllers/hotspotController');
const authMiddleware = require('../middleware/authMiddleware');

// Public routes
router.get('/virtual-tour/:virtual_tour_id', hotspotController.getByVirtualTour);

// Admin/Pengelola routes
router.post('/', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, hotspotController.create);
router.put('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, hotspotController.update);
router.delete('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, hotspotController.delete);

module.exports = router;
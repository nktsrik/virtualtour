const express = require('express');
const router = express.Router();
const favoriteController = require('../controllers/favoriteController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require authentication
router.use(authMiddleware.authenticate);

router.get('/', favoriteController.getMyFavorites);
router.post('/', favoriteController.addFavorite);
router.get('/check/:lokasi_id', favoriteController.checkFavorite);
router.delete('/:lokasi_id', favoriteController.removeFavorite);

module.exports = router;
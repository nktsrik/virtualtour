const express = require('express');
const router = express.Router();
const kategoriController = require('../controllers/kategoriLokasiController');
const authMiddleware = require('../middleware/authMiddleware');

// Public routes
router.get('/', kategoriController.getAll);
router.get('/:id', kategoriController.getById);

// Admin only routes
router.post('/', authMiddleware.authenticate, authMiddleware.authorizeAdmin, kategoriController.create);
router.put('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdmin, kategoriController.update);
router.delete('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdmin, kategoriController.delete);

module.exports = router;

const express = require('express');
const router = express.Router();
const statusController = require('../controllers/statusController');
const authMiddleware = require('../middleware/authMiddleware');

// Public routes
router.get('/', statusController.getAll);
router.get('/:id', statusController.getById);

// Admin only routes
router.post('/', authMiddleware.authenticate, authMiddleware.authorizeAdmin, statusController.create);
router.put('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdmin, statusController.update);
router.delete('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdmin, statusController.delete);

module.exports = router;
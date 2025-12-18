const express = require('express');
const router = express.Router();
const pengelolaController = require('../controllers/pengelolaController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require admin authentication
router.use(authMiddleware.authenticate);
router.use(authMiddleware.authorizeAdmin);

// CRUD Pengelola
router.post('/', pengelolaController.create);
router.get('/', pengelolaController.getAll);
router.get('/:id', pengelolaController.getById);
router.put('/:id', pengelolaController.update);
router.delete('/:id', pengelolaController.delete);

// Special actions
router.patch('/:id/toggle-status', pengelolaController.toggleStatus);
router.patch('/:id/reset-password', pengelolaController.resetPassword);

module.exports = router;
const express = require('express');
const router = express.Router();
const approvalController = require('../controllers/approvalController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require admin authentication
router.use(authMiddleware.authenticate);
router.use(authMiddleware.authorizeAdmin);

router.get('/pending', approvalController.getPendingContent);
router.get('/history', approvalController.getHistory);
router.post('/approve', approvalController.approve);
router.post('/reject', approvalController.reject);

module.exports = router;

const express = require('express');
const router = express.Router();
const lokasiController = require('../controllers/lokasiController');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = 'uploads/thumbnails';
    if (file.fieldname === 'audio') {
      folder = 'uploads/audio';
    }
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const prefix = file.fieldname === 'audio' ? 'audio' : 'thumb';
    const ext = path.extname(file.originalname);
    cb(null, `${prefix}_${Date.now()}${ext}`);
  }
});

const upload = multer({ storage: storage });

const uploadFields = upload.fields([
  { name: 'thumbnail', maxCount: 1 },
  { name: 'audio', maxCount: 1 }
]);

// Public routes
router.get('/', lokasiController.getAll);
router.get('/:id', lokasiController.getById);

// Admin/Pengelola routes
router.get('/admin/list', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, lokasiController.getAllAdmin);
router.post('/', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, uploadFields, lokasiController.create);
router.put('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, uploadFields, lokasiController.update);
router.patch('/:id/submit', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, lokasiController.submitForReview);

// Admin only
router.delete('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdmin, lokasiController.delete);

module.exports = router;
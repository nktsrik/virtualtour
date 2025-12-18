const express = require('express');
const router = express.Router();
const mediaGaleriController = require('../controllers/mediaGaleriController');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = 'uploads/galeri';
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `galeri_${Date.now()}${ext}`);
  }
});

const upload = multer({ storage: storage });

// Public routes
router.get('/lokasi/:lokasi_id', mediaGaleriController.getByLokasi);

// Admin/Pengelola routes
router.post('/', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, upload.single('file'), mediaGaleriController.create);
router.put('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, upload.single('file'), mediaGaleriController.update);
router.delete('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, mediaGaleriController.delete);

module.exports = router;
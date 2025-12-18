const express = require('express');
const router = express.Router();
const infoPointController = require('../controllers/infoPointController');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = 'uploads/info-points';
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `info_${Date.now()}${ext}`);
  }
});

const upload = multer({ storage: storage });

// Public routes
router.get('/virtual-tour/:virtual_tour_id', infoPointController.getByVirtualTour);
router.get('/:id', infoPointController.getById);

// Admin/Pengelola routes
router.post('/', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, upload.single('image'), infoPointController.create);
router.put('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, upload.single('image'), infoPointController.update);
router.delete('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, infoPointController.delete);

module.exports = router;
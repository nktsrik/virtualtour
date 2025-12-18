const express = require('express');
const router = express.Router();
const virtualTourController = require('../controllers/virtualtourController');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = 'uploads/images360';
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `360_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

// =======================
// PUBLIC ROUTES
// =======================
router.get('/', virtualTourController.getAll);
router.get('/:id', virtualTourController.getVirtualTourById);

// =======================
// ADMIN / PENGELOLA
// =======================
router.post('/', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, upload.single('image'), virtualTourController.createVirtualTour);

router.put('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdminOrPengelola, upload.single('image'), virtualTourController.updateVirtualTour);

router.delete('/:id', authMiddleware.authenticate, authMiddleware.authorizeAdmin, virtualTourController.deleteVirtualTour);


module.exports = router;

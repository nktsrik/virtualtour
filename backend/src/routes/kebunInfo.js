const express = require('express');
const router = express.Router();
const kebunInfoController = require('../controllers/kebunInfoController');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer storage untuk logo
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = 'uploads/logo';
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `logo_${Date.now()}${ext}`);
  }
});

const upload = multer({ storage: storage });

// Public route
router.get('/', kebunInfoController.getInfo);

// Admin only
router.put('/', authMiddleware.authenticate, authMiddleware.authorizeAdmin, upload.single('logo'), kebunInfoController.updateInfo);

module.exports = router;
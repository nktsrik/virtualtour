const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// CORS Configuration
// ==========================================
app.use(
  cors({
    origin: [
      'http://localhost:3000', // frontend next.js
      'http://localhost:5000', // optional
    ],
    credentials: true,
  })
);

// ==========================================
// Body Parser Middleware
// ==========================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// STATIC FILES - MUST BE BEFORE API ROUTES!
// ==========================================

// Path folder uploads (backend/uploads)
const uploadsPath = path.join(__dirname, 'uploads');
console.log('📁 Setting up static files from:', uploadsPath);

// Akses umum folder uploads
app.use('/uploads', express.static(uploadsPath));

// Akses langsung folder images360 → http://localhost:5000/images360/namafile.jpg
app.use('/images360', express.static(path.join(__dirname, 'uploads/images360')));

// ==========================================
// IMPORT ROUTES
// ==========================================
const authRoutes = require('./src/routes/auth');
const statusRoutes = require('./src/routes/status');
const kategoriLokasiRoutes = require('./src/routes/kategoriLokasi');
const pengelolaRoutes = require('./src/routes/pengelola');
const lokasiRoutes = require('./src/routes/lokasi');
const virtualTourRoutes = require('./src/routes/virtualTour');
const hotspotRoutes = require('./src/routes/hotspot');
const infoPointRoutes = require('./src/routes/infoPoint');
const mediaGaleriRoutes = require('./src/routes/mediaGaleri');
const visitHistoryRoutes = require('./src/routes/visitHistory');
const favoriteRoutes = require('./src/routes/favorite');
const notificationRoutes = require('./src/routes/notification');
const approvalRoutes = require('./src/routes/approval');
const kebunInfoRoutes = require('./src/routes/kebunInfo');

// ==========================================
// API ROUTES
// ==========================================
app.use('/api/auth', authRoutes);
app.use('/api/status', statusRoutes);
app.use('/api/kategori-lokasi', kategoriLokasiRoutes);
app.use('/api/pengelola', pengelolaRoutes);
app.use('/api/lokasi', lokasiRoutes);
app.use('/api/virtual-tour', virtualTourRoutes);
app.use('/api/hotspot', hotspotRoutes);
app.use('/api/info-point', infoPointRoutes);
app.use('/api/media-galeri', mediaGaleriRoutes);
app.use('/api/visit-history', visitHistoryRoutes);
app.use('/api/favorite', favoriteRoutes);
app.use('/api/notification', notificationRoutes);
app.use('/api/approval', approvalRoutes);
app.use('/api/kebun-info', kebunInfoRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Virtual Tour Kebun Raya API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ==========================================
// ERROR HANDLERS (MUST BE LAST!)
// ==========================================
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// 404 handler - MUST BE ABSOLUTE LAST
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path,
  });
});

// ==========================================
// START SERVER
// ==========================================
app.listen(PORT, () => {
  console.log('═══════════════════════════════════════════════════');
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📁 Static files (uploads): http://localhost:${PORT}/uploads`);
  console.log(`📁 Static files (images360): http://localhost:${PORT}/images360`);
  console.log(`📁 Uploads path: ${uploadsPath}`);
  console.log('═══════════════════════════════════════════════════');
});

module.exports = app;

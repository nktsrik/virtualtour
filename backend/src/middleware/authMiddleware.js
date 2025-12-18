const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Authenticate JWT Token
exports.authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Akses ditolak. Token tidak ditemukan.'
      });
    }

    
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      'SELECT id, role, is_active FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User tidak ditemukan.'
      });
    }

    if (!result.rows[0].is_active) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda telah dinonaktifkan.'
      });
    }

    req.user = {
      id: decoded.userId,
      role: decoded.role
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Token tidak valid.'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Silakan login ulang.'
      });
    }
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal autentikasi.',
      error: error.message
    });
  }
};

// Authorize Admin Only
exports.authorizeAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak. Hanya admin.'
    });
  }
  next();
};

// Authorize Pengelola Only
exports.authorizePengelola = (req, res, next) => {
  if (req.user.role !== 'pengelola') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak. Hanya pengelola.'
    });
  }
  next();
};

// Authorize Admin or Pengelola
exports.authorizeAdminOrPengelola = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'pengelola') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak. Hanya admin atau pengelola.'
    });
  }
  next();
};

// Optional Auth (untuk endpoint publik yang butuh info user jika login)
exports.optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      'SELECT id, role, is_active FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length > 0 && result.rows[0].is_active) {
      req.user = {
        id: decoded.userId,
        role: decoded.role
      };
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    req.user = null;
    next();
  }
};
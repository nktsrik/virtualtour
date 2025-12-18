const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const pool = require('../config/database');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// =====================================================
// REGISTER (Visitor only)
// =====================================================
exports.register = async (req, res) => {
  const client = await pool.connect();
  try {
    const { nama, email, password, telepon, alamat } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nama, email, dan password wajib diisi'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Format email tidak valid'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 6 karakter'
      });
    }

    const emailCheck = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (emailCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email sudah terdaftar'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await client.query(
      `INSERT INTO users (nama, email, password, telepon, alamat, role) 
       VALUES ($1, $2, $3, $4, $5, 'visitor') 
       RETURNING id, nama, email, telepon, alamat, role, created_at`,
      [nama, email, hashedPassword, telepon, alamat]
    );

    const user = result.rows[0];
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: { user, token }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal melakukan registrasi',
      error: error.message
    });
  } finally {
    client.release();
  }
};

// =====================================================
// LOGIN (Visitor & Pengelola)
// =====================================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email dan password wajib diisi'
      });
    }

    const result = await pool.query(
      `SELECT id, nama, email, password, role, image, is_active
       FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah'
      });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda telah dinonaktifkan. Hubungi admin.'
      });
    }

//    if (user.role === 'admin') {
//     return res.status(403).json({
//        success: false,
//        message: 'Admin harus login menggunakan Google SSO'
//      });
//    }

    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah'
      });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    delete user.password;

    res.json({
      success: true,
      message: 'Login berhasil',
      data: { user, token }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal login',
      error: error.message
    });
  }
};

// =====================================================
// GOOGLE LOGIN (Admin only)
// =====================================================
exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: 'Google credential wajib diisi'
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    let result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    let user;

    if (result.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak terdaftar sebagai admin. Hubungi administrator.'
      });
    }

    user = result.rows[0];

    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Login Google hanya untuk admin. Gunakan login biasa.'
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Akun admin Anda telah dinonaktifkan.'
      });
    }

    await pool.query(
      `UPDATE users SET google_id = $1, image = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [googleId, picture, user.id]
    );

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    delete user.password;

    res.json({
      success: true,
      message: 'Login admin berhasil',
      data: { user, token }
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal login dengan Google',
      error: error.message
    });
  }
};

// =====================================================
// GET PROFILE
// =====================================================
exports.getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, nama, email, telepon, alamat, image, role, is_active, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data profile',
      error: error.message
    });
  }
};

// =====================================================
// UPDATE PROFILE
// =====================================================
exports.updateProfile = async (req, res) => {
  try {
    const { nama, telepon, alamat } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama wajib diisi'
      });
    }

    const result = await pool.query(
      `UPDATE users 
       SET nama = $1, telepon = $2, alamat = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING id, nama, email, telepon, alamat, image, role, updated_at`,
      [nama, telepon, alamat, req.user.id]
    );

    res.json({
      success: true,
      message: 'Profile berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal update profile',
      error: error.message
    });
  }
};

// =====================================================
// CHANGE PASSWORD
// =====================================================
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password lama dan baru wajib diisi'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 6 karakter'
      });
    }

    const userResult = await pool.query(
      'SELECT password, role FROM users WHERE id = $1',
      [req.user.id]
    );

    const user = userResult.rows[0];

    if (user.role === 'admin' && !user.password) {
      return res.status(400).json({
        success: false,
        message: 'Admin dengan Google SSO tidak bisa ganti password disini'
      });
    }

    const isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Password lama salah'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query(
      'UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [hashedPassword, req.user.id]
    );

    res.json({
      success: true,
      message: 'Password berhasil diubah'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengubah password',
      error: error.message
    });
  }
};

// =====================================================
// VERIFY TOKEN
// =====================================================
exports.verifyToken = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nama, email, role, image, is_active FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({
        success: false,
        message: 'Session tidak valid'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Verify token error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal verifikasi token',
      error: error.message
    });
  }
};
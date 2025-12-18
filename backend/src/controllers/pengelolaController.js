const bcrypt = require('bcryptjs');
const pool = require('../config/database');

// Create Pengelola (Admin only)
exports.create = async (req, res) => {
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
      `INSERT INTO users (nama, email, password, telepon, alamat, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'pengelola', TRUE)
       RETURNING id, nama, email, telepon, alamat, role, is_active, created_at`,
      [nama, email, hashedPassword, telepon, alamat]
    );

    res.status(201).json({
      success: true,
      message: 'Akun pengelola berhasil dibuat',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create pengelola error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat akun pengelola',
      error: error.message
    });
  } finally {
    client.release();
  }
};

// Get All Pengelola (Admin only)
exports.getAll = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', is_active } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = "WHERE role = 'pengelola'";
    const params = [];
    let paramIndex = 1;

    if (search) {
      whereClause += ` AND (nama ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (is_active !== undefined) {
      whereClause += ` AND is_active = $${paramIndex}`;
      params.push(is_active === 'true');
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM users ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT id, nama, email, telepon, alamat, is_active, created_at
       FROM users
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get all pengelola error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pengelola',
      error: error.message
    });
  }
};

// Get Pengelola by ID (Admin only)
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT id, nama, email, telepon, alamat, is_active, created_at
       FROM users
       WHERE id = $1 AND role = 'pengelola'`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengelola tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get pengelola by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pengelola',
      error: error.message
    });
  }
};

// Update Pengelola (Admin only)
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, telepon, alamat } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama wajib diisi'
      });
    }

    const checkExist = await pool.query(
      "SELECT id FROM users WHERE id = $1 AND role = 'pengelola'",
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengelola tidak ditemukan'
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET nama = $1, telepon = $2, alamat = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND role = 'pengelola'
       RETURNING id, nama, email, telepon, alamat, is_active, updated_at`,
      [nama, telepon, alamat, id]
    );

    res.json({
      success: true,
      message: 'Data pengelola berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update pengelola error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate data pengelola',
      error: error.message
    });
  }
};

// Toggle Pengelola Status (Admin only)
exports.toggleStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const checkExist = await pool.query(
      "SELECT id, is_active, nama FROM users WHERE id = $1 AND role = 'pengelola'",
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengelola tidak ditemukan'
      });
    }

    const currentStatus = checkExist.rows[0].is_active;
    const newStatus = !currentStatus;

    await pool.query(
      'UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Pengelola "${checkExist.rows[0].nama}" berhasil ${newStatus ? 'diaktifkan' : 'dinonaktifkan'}`,
      data: { id: parseInt(id), is_active: newStatus }
    });
  } catch (error) {
    console.error('Toggle pengelola status error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengubah status pengelola',
      error: error.message
    });
  }
};

// Reset Password Pengelola (Admin only)
exports.resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 6 karakter'
      });
    }

    const checkExist = await pool.query(
      "SELECT id, nama FROM users WHERE id = $1 AND role = 'pengelola'",
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengelola tidak ditemukan'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query(
      'UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [hashedPassword, id]
    );

    res.json({
      success: true,
      message: `Password untuk "${checkExist.rows[0].nama}" berhasil direset`
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mereset password',
      error: error.message
    });
  }
};

// Delete Pengelola (Admin only) - Soft delete
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const checkExist = await pool.query(
      "SELECT id, nama FROM users WHERE id = $1 AND role = 'pengelola'",
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengelola tidak ditemukan'
      });
    }

    await pool.query(
      'UPDATE users SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    res.json({
      success: true,
      message: `Pengelola "${checkExist.rows[0].nama}" berhasil dinonaktifkan`
    });
  } catch (error) {
    console.error('Delete pengelola error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus pengelola',
      error: error.message
    });
  }
};
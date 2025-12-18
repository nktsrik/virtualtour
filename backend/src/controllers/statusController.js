const pool = require('../config/database');

// Get All Status
exports.getAll = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM status ORDER BY id ASC'
    );

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get all status error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data status',
      error: error.message
    });
  }
};

// Get Status by ID
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM status WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Status tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get status by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data status',
      error: error.message
    });
  }
};

// Create Status (Admin only)
exports.create = async (req, res) => {
  try {
    const { nama, deskripsi } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama status wajib diisi'
      });
    }

    const checkExist = await pool.query(
      'SELECT id FROM status WHERE LOWER(nama) = LOWER($1)',
      [nama]
    );

    if (checkExist.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Status dengan nama tersebut sudah ada'
      });
    }

    const result = await pool.query(
      `INSERT INTO status (nama, deskripsi)
       VALUES ($1, $2)
       RETURNING *`,
      [nama, deskripsi]
    );

    res.status(201).json({
      success: true,
      message: 'Status berhasil ditambahkan',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create status error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan status',
      error: error.message
    });
  }
};

// Update Status (Admin only)
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, deskripsi } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama status wajib diisi'
      });
    }

    const checkExist = await pool.query(
      'SELECT id FROM status WHERE id = $1',
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Status tidak ditemukan'
      });
    }

    const checkDuplicate = await pool.query(
      'SELECT id FROM status WHERE LOWER(nama) = LOWER($1) AND id != $2',
      [nama, id]
    );

    if (checkDuplicate.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Status dengan nama tersebut sudah ada'
      });
    }

    const result = await pool.query(
      `UPDATE status SET nama = $1, deskripsi = $2 WHERE id = $3 RETURNING *`,
      [nama, deskripsi, id]
    );

    res.json({
      success: true,
      message: 'Status berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate status',
      error: error.message
    });
  }
};

// Delete Status (Admin only)
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const checkExist = await pool.query(
      'SELECT id, nama FROM status WHERE id = $1',
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Status tidak ditemukan'
      });
    }

    // Cek apakah status digunakan di lokasi atau virtual_tour
    const checkUsage = await pool.query(
      `SELECT 
        (SELECT COUNT(*) FROM lokasi WHERE status_id = $1) as lokasi_count,
        (SELECT COUNT(*) FROM virtual_tour WHERE status_id = $1) as tour_count`,
      [id]
    );

    const { lokasi_count, tour_count } = checkUsage.rows[0];

    if (parseInt(lokasi_count) > 0 || parseInt(tour_count) > 0) {
      return res.status(400).json({
        success: false,
        message: `Status tidak bisa dihapus karena masih digunakan oleh ${lokasi_count} lokasi dan ${tour_count} virtual tour`
      });
    }

    await pool.query('DELETE FROM status WHERE id = $1', [id]);

    res.json({
      success: true,
      message: `Status "${checkExist.rows[0].nama}" berhasil dihapus`
    });
  } catch (error) {
    console.error('Delete status error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus status',
      error: error.message
    });
  }
};
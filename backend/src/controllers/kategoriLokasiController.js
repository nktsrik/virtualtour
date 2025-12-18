const pool = require('../config/database');

// Get All Kategori Lokasi
exports.getAll = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT k.*, 
        (SELECT COUNT(*) FROM lokasi WHERE kategori_id = k.id) as total_lokasi
       FROM kategori_lokasi k
       ORDER BY k.nama ASC`
    );

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get all kategori error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kategori',
      error: error.message
    });
  }
};

// Get Kategori by ID
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT k.*,
        (SELECT COUNT(*) FROM lokasi WHERE kategori_id = k.id) as total_lokasi
       FROM kategori_lokasi k
       WHERE k.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get kategori by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data kategori',
      error: error.message
    });
  }
};

// Create Kategori (Admin only)
exports.create = async (req, res) => {
  try {
    const { nama, deskripsi, icon } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori wajib diisi'
      });
    }

    const checkExist = await pool.query(
      'SELECT id FROM kategori_lokasi WHERE LOWER(nama) = LOWER($1)',
      [nama]
    );

    if (checkExist.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Kategori dengan nama tersebut sudah ada'
      });
    }

    const result = await pool.query(
      `INSERT INTO kategori_lokasi (nama, deskripsi, icon)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [nama, deskripsi, icon]
    );

    res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create kategori error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan kategori',
      error: error.message
    });
  }
};

// Update Kategori (Admin only)
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, deskripsi, icon } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori wajib diisi'
      });
    }

    const checkExist = await pool.query(
      'SELECT id FROM kategori_lokasi WHERE id = $1',
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan'
      });
    }

    const checkDuplicate = await pool.query(
      'SELECT id FROM kategori_lokasi WHERE LOWER(nama) = LOWER($1) AND id != $2',
      [nama, id]
    );

    if (checkDuplicate.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Kategori dengan nama tersebut sudah ada'
      });
    }

    const result = await pool.query(
      `UPDATE kategori_lokasi 
       SET nama = $1, deskripsi = $2, icon = $3
       WHERE id = $4
       RETURNING *`,
      [nama, deskripsi, icon, id]
    );

    res.json({
      success: true,
      message: 'Kategori berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update kategori error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate kategori',
      error: error.message
    });
  }
};

// Delete Kategori (Admin only)
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const checkExist = await pool.query(
      'SELECT id, nama FROM kategori_lokasi WHERE id = $1',
      [id]
    );

    if (checkExist.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan'
      });
    }

    // Cek apakah kategori digunakan di lokasi
    const checkUsage = await pool.query(
      'SELECT COUNT(*) as count FROM lokasi WHERE kategori_id = $1',
      [id]
    );

    if (parseInt(checkUsage.rows[0].count) > 0) {
      return res.status(400).json({
        success: false,
        message: `Kategori tidak bisa dihapus karena masih digunakan oleh ${checkUsage.rows[0].count} lokasi`
      });
    }

    await pool.query('DELETE FROM kategori_lokasi WHERE id = $1', [id]);

    res.json({
      success: true,
      message: `Kategori "${checkExist.rows[0].nama}" berhasil dihapus`
    });
  } catch (error) {
    console.error('Delete kategori error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kategori',
      error: error.message
    });
  }
};
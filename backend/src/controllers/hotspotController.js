const pool = require('../config/database');

// Get Hotspots by Virtual Tour
exports.getByVirtualTour = async (req, res) => {
  try {
    const { virtual_tour_id } = req.params;

    const result = await pool.query(
      `SELECT h.*, vt.nama as target_nama
       FROM hotspots h
       LEFT JOIN virtual_tour vt ON h.target_tour_id = vt.id
       WHERE h.virtual_tour_id = $1
       ORDER BY h.created_at ASC`,
      [virtual_tour_id]
    );

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get hotspots error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data hotspot',
      error: error.message
    });
  }
};

// Create Hotspot
exports.create = async (req, res) => {
  try {
    const { virtual_tour_id, target_tour_id, pitch, yaw, text } = req.body;

    if (!virtual_tour_id || pitch === undefined || yaw === undefined) {
      return res.status(400).json({
        success: false,
        message: 'virtual_tour_id, pitch, dan yaw wajib diisi'
      });
    }

    // Cek virtual tour exists
    const tourCheck = await pool.query(
      'SELECT id, created_by FROM virtual_tour WHERE id = $1',
      [virtual_tour_id]
    );

    if (tourCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Virtual tour tidak ditemukan'
      });
    }

    // Cek ownership untuk pengelola
    if (req.user.role === 'pengelola' && tourCheck.rows[0].created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    // Cek target tour exists jika ada
    if (target_tour_id) {
      const targetCheck = await pool.query('SELECT id FROM virtual_tour WHERE id = $1', [target_tour_id]);
      if (targetCheck.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Target virtual tour tidak ditemukan'
        });
      }
    }

    const result = await pool.query(
      `INSERT INTO hotspots (virtual_tour_id, target_tour_id, pitch, yaw, text)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [virtual_tour_id, target_tour_id, pitch, yaw, text]
    );

    res.status(201).json({
      success: true,
      message: 'Hotspot berhasil ditambahkan',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create hotspot error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan hotspot',
      error: error.message
    });
  }
};

// Update Hotspot
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { target_tour_id, pitch, yaw, text } = req.body;

    if (pitch === undefined || yaw === undefined) {
      return res.status(400).json({
        success: false,
        message: 'pitch dan yaw wajib diisi'
      });
    }

    const checkResult = await pool.query(
      `SELECT h.*, vt.created_by
       FROM hotspots h
       JOIN virtual_tour vt ON h.virtual_tour_id = vt.id
       WHERE h.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Hotspot tidak ditemukan'
      });
    }

    if (req.user.role === 'pengelola' && checkResult.rows[0].created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    const result = await pool.query(
      `UPDATE hotspots
       SET target_tour_id = $1, pitch = $2, yaw = $3, text = $4
       WHERE id = $5
       RETURNING *`,
      [target_tour_id, pitch, yaw, text, id]
    );

    res.json({
      success: true,
      message: 'Hotspot berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update hotspot error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate hotspot',
      error: error.message
    });
  }
};

// Delete Hotspot
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const checkResult = await pool.query(
      `SELECT h.*, vt.created_by
       FROM hotspots h
       JOIN virtual_tour vt ON h.virtual_tour_id = vt.id
       WHERE h.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Hotspot tidak ditemukan'
      });
    }

    if (req.user.role === 'pengelola' && checkResult.rows[0].created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    await pool.query('DELETE FROM hotspots WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Hotspot berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete hotspot error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus hotspot',
      error: error.message
    });
  }
};
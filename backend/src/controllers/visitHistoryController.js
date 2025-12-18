const pool = require('../config/database');

// Get Visit History by User
exports.getMyHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      'SELECT COUNT(*) FROM visit_history WHERE user_id = $1',
      [userId]
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT vh.*, l.nama as lokasi_nama, l.thumbnail, k.nama as kategori_nama
       FROM visit_history vh
       JOIN lokasi l ON vh.lokasi_id = l.id
       LEFT JOIN kategori_lokasi k ON l.kategori_id = k.id
       WHERE vh.user_id = $1
       ORDER BY vh.visited_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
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
    console.error('Get visit history error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil riwayat kunjungan',
      error: error.message
    });
  }
};

// Get Unique Visited Locations
exports.getVisitedLocations = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT DISTINCT ON (l.id) l.id, l.nama, l.thumbnail, l.deskripsi, 
              k.nama as kategori_nama, vh.visited_at as last_visited
       FROM visit_history vh
       JOIN lokasi l ON vh.lokasi_id = l.id
       LEFT JOIN kategori_lokasi k ON l.kategori_id = k.id
       WHERE vh.user_id = $1
       ORDER BY l.id, vh.visited_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get visited locations error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data lokasi yang dikunjungi',
      error: error.message
    });
  }
};

// Record Visit (dipanggil saat user masuk ke lokasi)
exports.recordVisit = async (req, res) => {
  try {
    const { lokasi_id } = req.body;
    const userId = req.user.id;

    if (!lokasi_id) {
      return res.status(400).json({
        success: false,
        message: 'lokasi_id wajib diisi'
      });
    }

    // Cek lokasi exists
    const lokasiCheck = await pool.query('SELECT id FROM lokasi WHERE id = $1', [lokasi_id]);
    if (lokasiCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan'
      });
    }

    const result = await pool.query(
      `INSERT INTO visit_history (user_id, lokasi_id)
       VALUES ($1, $2)
       RETURNING *`,
      [userId, lokasi_id]
    );

    res.status(201).json({
      success: true,
      message: 'Kunjungan berhasil dicatat',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Record visit error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mencatat kunjungan',
      error: error.message
    });
  }
};

// Clear History (hapus semua riwayat user)
exports.clearHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    await pool.query('DELETE FROM visit_history WHERE user_id = $1', [userId]);

    res.json({
      success: true,
      message: 'Riwayat kunjungan berhasil dihapus'
    });
  } catch (error) {
    console.error('Clear history error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus riwayat',
      error: error.message
    });
  }
};
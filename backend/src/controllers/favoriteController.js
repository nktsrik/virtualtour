const pool = require('../config/database');

// Get My Favorites
exports.getMyFavorites = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT uf.id, uf.created_at as favorited_at, 
              l.id as lokasi_id, l.nama, l.deskripsi, l.thumbnail,
              k.nama as kategori_nama
       FROM user_favorites uf
       JOIN lokasi l ON uf.lokasi_id = l.id
       LEFT JOIN kategori_lokasi k ON l.kategori_id = k.id
       WHERE uf.user_id = $1
       ORDER BY uf.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data favorit',
      error: error.message
    });
  }
};

// Add to Favorites
exports.addFavorite = async (req, res) => {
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
    const lokasiCheck = await pool.query('SELECT id, nama FROM lokasi WHERE id = $1', [lokasi_id]);
    if (lokasiCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan'
      });
    }

    // Cek sudah difavoritkan belum
    const existCheck = await pool.query(
      'SELECT id FROM user_favorites WHERE user_id = $1 AND lokasi_id = $2',
      [userId, lokasi_id]
    );

    if (existCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Lokasi sudah ada di favorit'
      });
    }

    const result = await pool.query(
      `INSERT INTO user_favorites (user_id, lokasi_id)
       VALUES ($1, $2)
       RETURNING *`,
      [userId, lokasi_id]
    );

    res.status(201).json({
      success: true,
      message: `"${lokasiCheck.rows[0].nama}" ditambahkan ke favorit`,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan favorit',
      error: error.message
    });
  }
};

// Remove from Favorites
exports.removeFavorite = async (req, res) => {
  try {
    const { lokasi_id } = req.params;
    const userId = req.user.id;

    const checkResult = await pool.query(
      `SELECT uf.id, l.nama
       FROM user_favorites uf
       JOIN lokasi l ON uf.lokasi_id = l.id
       WHERE uf.user_id = $1 AND uf.lokasi_id = $2`,
      [userId, lokasi_id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Favorit tidak ditemukan'
      });
    }

    await pool.query(
      'DELETE FROM user_favorites WHERE user_id = $1 AND lokasi_id = $2',
      [userId, lokasi_id]
    );

    res.json({
      success: true,
      message: `"${checkResult.rows[0].nama}" dihapus dari favorit`
    });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus favorit',
      error: error.message
    });
  }
};

// Check if Lokasi is Favorited
exports.checkFavorite = async (req, res) => {
  try {
    const { lokasi_id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      'SELECT id FROM user_favorites WHERE user_id = $1 AND lokasi_id = $2',
      [userId, lokasi_id]
    );

    res.json({
      success: true,
      is_favorited: result.rows.length > 0
    });
  } catch (error) {
    console.error('Check favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengecek favorit',
      error: error.message
    });
  }
};
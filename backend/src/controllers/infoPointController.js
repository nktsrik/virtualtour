const pool = require('../config/database');
const { deleteFile } = require('../middleware/uploadMiddleware');

// Get Info Points by Virtual Tour
exports.getByVirtualTour = async (req, res) => {
  try {
    const { virtual_tour_id } = req.params;

    const result = await pool.query(
      `SELECT * FROM info_points
       WHERE virtual_tour_id = $1
       ORDER BY created_at ASC`,
      [virtual_tour_id]
    );

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get info points error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data info point',
      error: error.message
    });
  }
};

// Get Info Point by ID
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM info_points WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Info point tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get info point by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data info point',
      error: error.message
    });
  }
};

// Create Info Point
exports.create = async (req, res) => {
  try {
    const { virtual_tour_id, judul, deskripsi, pitch, yaw } = req.body;

    if (!virtual_tour_id || !judul || pitch === undefined || yaw === undefined) {
      if (req.file) deleteFile(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'virtual_tour_id, judul, pitch, dan yaw wajib diisi'
      });
    }

    // Cek virtual tour exists
    const tourCheck = await pool.query(
      'SELECT id, created_by FROM virtual_tour WHERE id = $1',
      [virtual_tour_id]
    );

    if (tourCheck.rows.length === 0) {
      if (req.file) deleteFile(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Virtual tour tidak ditemukan'
      });
    }

    if (req.user.role === 'pengelola' && tourCheck.rows[0].created_by !== req.user.id) {
      if (req.file) deleteFile(req.file.path);
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    const imagePath = req.file ? req.file.path : null;

    const result = await pool.query(
      `INSERT INTO info_points (virtual_tour_id, judul, deskripsi, image_path, pitch, yaw)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [virtual_tour_id, judul, deskripsi, imagePath, pitch, yaw]
    );

    res.status(201).json({
      success: true,
      message: 'Info point berhasil ditambahkan',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create info point error:', error);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan info point',
      error: error.message
    });
  }
};

// Update Info Point
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { judul, deskripsi, pitch, yaw } = req.body;

    if (!judul || pitch === undefined || yaw === undefined) {
      if (req.file) deleteFile(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'judul, pitch, dan yaw wajib diisi'
      });
    }

    const checkResult = await pool.query(
      `SELECT ip.*, vt.created_by
       FROM info_points ip
       JOIN virtual_tour vt ON ip.virtual_tour_id = vt.id
       WHERE ip.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      if (req.file) deleteFile(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Info point tidak ditemukan'
      });
    }

    const infoPoint = checkResult.rows[0];

    if (req.user.role === 'pengelola' && infoPoint.created_by !== req.user.id) {
      if (req.file) deleteFile(req.file.path);
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    let imagePath = infoPoint.image_path;
    if (req.file) {
      if (infoPoint.image_path) deleteFile(infoPoint.image_path);
      imagePath = req.file.path;
    }

    const result = await pool.query(
      `UPDATE info_points
       SET judul = $1, deskripsi = $2, image_path = $3, pitch = $4, yaw = $5
       WHERE id = $6
       RETURNING *`,
      [judul, deskripsi, imagePath, pitch, yaw, id]
    );

    res.json({
      success: true,
      message: 'Info point berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update info point error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate info point',
      error: error.message
    });
  }
};

// Delete Info Point
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const checkResult = await pool.query(
      `SELECT ip.*, vt.created_by
       FROM info_points ip
       JOIN virtual_tour vt ON ip.virtual_tour_id = vt.id
       WHERE ip.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Info point tidak ditemukan'
      });
    }

    const infoPoint = checkResult.rows[0];

    if (req.user.role === 'pengelola' && infoPoint.created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    if (infoPoint.image_path) deleteFile(infoPoint.image_path);

    await pool.query('DELETE FROM info_points WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Info point berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete info point error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus info point',
      error: error.message
    });
  }
};
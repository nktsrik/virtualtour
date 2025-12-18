const pool = require('../config/database');
const { deleteFile } = require('../middleware/uploadMiddleware');

// Get Media by Lokasi
exports.getByLokasi = async (req, res) => {
  try {
    const { lokasi_id } = req.params;

    const result = await pool.query(
      'SELECT * FROM media_galeri WHERE lokasi_id = $1 ORDER BY created_at DESC',
      [lokasi_id]
    );

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get media galeri error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data galeri',
      error: error.message
    });
  }
};

// Create Media (Upload)
exports.create = async (req, res) => {
  try {
    const { lokasi_id, nama } = req.body;

    if (!lokasi_id) {
      if (req.file) deleteFile(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'lokasi_id wajib diisi'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File gambar wajib diupload'
      });
    }

    // Cek lokasi exists
    const lokasiCheck = await pool.query(
      'SELECT id, created_by FROM lokasi WHERE id = $1',
      [lokasi_id]
    );

    if (lokasiCheck.rows.length === 0) {
      deleteFile(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan'
      });
    }

    if (req.user.role === 'pengelola' && lokasiCheck.rows[0].created_by !== req.user.id) {
      deleteFile(req.file.path);
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    const result = await pool.query(
      `INSERT INTO media_galeri (nama, file_path, lokasi_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [nama || req.file.originalname, req.file.path, lokasi_id]
    );

    res.status(201).json({
      success: true,
      message: 'Gambar berhasil diupload',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create media error:', error);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupload gambar',
      error: error.message
    });
  }
};

// Update Media
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama } = req.body;

    const checkResult = await pool.query(
      `SELECT mg.*, l.created_by
       FROM media_galeri mg
       JOIN lokasi l ON mg.lokasi_id = l.id
       WHERE mg.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      if (req.file) deleteFile(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Media tidak ditemukan'
      });
    }

    const media = checkResult.rows[0];

    if (req.user.role === 'pengelola' && media.created_by !== req.user.id) {
      if (req.file) deleteFile(req.file.path);
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    let filePath = media.file_path;
    if (req.file) {
      deleteFile(media.file_path);
      filePath = req.file.path;
    }

    const result = await pool.query(
      `UPDATE media_galeri SET nama = $1, file_path = $2 WHERE id = $3 RETURNING *`,
      [nama || media.nama, filePath, id]
    );

    res.json({
      success: true,
      message: 'Media berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update media error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate media',
      error: error.message
    });
  }
};

// Delete Media
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const checkResult = await pool.query(
      `SELECT mg.*, l.created_by
       FROM media_galeri mg
       JOIN lokasi l ON mg.lokasi_id = l.id
       WHERE mg.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Media tidak ditemukan'
      });
    }

    const media = checkResult.rows[0];

    if (req.user.role === 'pengelola' && media.created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses'
      });
    }

    deleteFile(media.file_path);
    await pool.query('DELETE FROM media_galeri WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Media berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete media error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus media',
      error: error.message
    });
  }
};
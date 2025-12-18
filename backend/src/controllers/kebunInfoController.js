const pool = require('../config/database');
const { deleteFile } = require('../middleware/uploadMiddleware');

// Get Kebun Info (Public)
exports.getInfo = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM kebun_info LIMIT 1');

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Informasi kebun raya belum diatur'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get kebun info error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil informasi kebun raya',
      error: error.message
    });
  }
};

// Update Kebun Info (Admin only)
exports.updateInfo = async (req, res) => {
  try {
    const { nama, deskripsi, alamat, telepon, email, jam_operasional, harga_tiket } = req.body;

    // Cek apakah sudah ada data
    const checkResult = await pool.query('SELECT * FROM kebun_info LIMIT 1');

    let result;
    let logoPath = null;

    if (req.file) {
      logoPath = req.file.path;
      // Hapus logo lama jika ada
      if (checkResult.rows.length > 0 && checkResult.rows[0].logo_path) {
        deleteFile(checkResult.rows[0].logo_path);
      }
    } else if (checkResult.rows.length > 0) {
      logoPath = checkResult.rows[0].logo_path;
    }

    if (checkResult.rows.length === 0) {
      // Insert baru
      result = await pool.query(
        `INSERT INTO kebun_info (nama, deskripsi, alamat, telepon, email, jam_operasional, harga_tiket, logo_path)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [nama, deskripsi, alamat, telepon, email, jam_operasional, harga_tiket, logoPath]
      );
    } else {
      // Update existing
      result = await pool.query(
        `UPDATE kebun_info
         SET nama = $1, deskripsi = $2, alamat = $3, telepon = $4, email = $5, 
             jam_operasional = $6, harga_tiket = $7, logo_path = $8, updated_at = CURRENT_TIMESTAMP
         WHERE id = $9
         RETURNING *`,
        [nama, deskripsi, alamat, telepon, email, jam_operasional, harga_tiket, logoPath, checkResult.rows[0].id]
      );
    }

    res.json({
      success: true,
      message: 'Informasi kebun raya berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update kebun info error:', error);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate informasi kebun raya',
      error: error.message
    });
  }
};
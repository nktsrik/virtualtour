const pool = require('../config/database');
const { deleteFile } = require('../middleware/uploadMiddleware');

// Get All Lokasi (Public - hanya yang published)
exports.getAll = async (req, res) => {
  try {
    const { kategori_id, search } = req.query;

    let query = `
      SELECT l.*, k.nama as kategori_nama, s.nama as status_nama,
        (SELECT COUNT(*) FROM virtual_tour WHERE lokasi_id = l.id) as total_tour
      FROM lokasi l
      LEFT JOIN kategori_lokasi k ON l.kategori_id = k.id
      LEFT JOIN status s ON l.status_id = s.id
      WHERE s.nama = 'published'
    `;
    const params = [];
    let paramIndex = 1;

    if (kategori_id) {
      query += ` AND l.kategori_id = $${paramIndex}`;
      params.push(kategori_id);
      paramIndex++;
    }

    if (search) {
      query += ` AND (l.nama ILIKE $${paramIndex} OR l.deskripsi ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += ' ORDER BY l.urutan ASC, l.nama ASC';

    const result = await pool.query(query, params);

    res.json({
      success: true,
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Get all lokasi error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data lokasi',
      error: error.message
    });
  }
};

// Get All Lokasi (Admin/Pengelola - semua status)
exports.getAllAdmin = async (req, res) => {
  try {
    const { kategori_id, status_id, search, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (kategori_id) {
      whereClause += ` AND l.kategori_id = $${paramIndex}`;
      params.push(kategori_id);
      paramIndex++;
    }

    if (status_id) {
      whereClause += ` AND l.status_id = $${paramIndex}`;
      params.push(status_id);
      paramIndex++;
    }

    if (search) {
      whereClause += ` AND (l.nama ILIKE $${paramIndex} OR l.deskripsi ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    // Jika pengelola, hanya lihat yang dia buat
    if (req.user.role === 'pengelola') {
      whereClause += ` AND l.created_by = $${paramIndex}`;
      params.push(req.user.id);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM lokasi l ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT l.*, k.nama as kategori_nama, s.nama as status_nama, u.nama as created_by_nama
       FROM lokasi l
       LEFT JOIN kategori_lokasi k ON l.kategori_id = k.id
       LEFT JOIN status s ON l.status_id = s.id
       LEFT JOIN users u ON l.created_by = u.id
       ${whereClause}
       ORDER BY l.created_at DESC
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
    console.error('Get all lokasi admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data lokasi',
      error: error.message
    });
  }
};

// Get Lokasi by ID
exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT l.*, k.nama as kategori_nama, s.nama as status_nama, u.nama as created_by_nama
       FROM lokasi l
       LEFT JOIN kategori_lokasi k ON l.kategori_id = k.id
       LEFT JOIN status s ON l.status_id = s.id
       LEFT JOIN users u ON l.created_by = u.id
       WHERE l.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get lokasi by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data lokasi',
      error: error.message
    });
  }
};

// Create Lokasi (Pengelola)
exports.create = async (req, res) => {
  try {
    const { nama, deskripsi, kategori_id, urutan } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama lokasi wajib diisi'
      });
    }

    // Get status draft
    const statusResult = await pool.query(
      "SELECT id FROM status WHERE nama = 'draft'"
    );
    const draftStatusId = statusResult.rows[0]?.id || 1;

    // Handle file uploads
    let thumbnailPath = null;
    let audioPath = null;

    if (req.files) {
      if (req.files.thumbnail) {
        thumbnailPath = req.files.thumbnail[0].path;
      }
      if (req.files.audio) {
        audioPath = req.files.audio[0].path;
      }
    }

    const result = await pool.query(
      `INSERT INTO lokasi (nama, deskripsi, thumbnail, audio_path, urutan, kategori_id, status_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [nama, deskripsi, thumbnailPath, audioPath, urutan || 0, kategori_id, draftStatusId, req.user.id]
    );

    res.status(201).json({
      success: true,
      message: 'Lokasi berhasil ditambahkan',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create lokasi error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menambahkan lokasi',
      error: error.message
    });
  }
};

// Update Lokasi (Pengelola - hanya yang dia buat)
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, deskripsi, kategori_id, urutan } = req.body;

    if (!nama) {
      return res.status(400).json({
        success: false,
        message: 'Nama lokasi wajib diisi'
      });
    }

    // Cek lokasi exists dan ownership
    const checkResult = await pool.query(
      'SELECT * FROM lokasi WHERE id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan'
      });
    }

    const lokasi = checkResult.rows[0];

    // Pengelola hanya bisa edit miliknya
    if (req.user.role === 'pengelola' && lokasi.created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk mengedit lokasi ini'
      });
    }

    // Handle file uploads
    let thumbnailPath = lokasi.thumbnail;
    let audioPath = lokasi.audio_path;

    if (req.files) {
      if (req.files.thumbnail) {
        // Hapus file lama
        if (lokasi.thumbnail) deleteFile(lokasi.thumbnail);
        thumbnailPath = req.files.thumbnail[0].path;
      }
      if (req.files.audio) {
        // Hapus file lama
        if (lokasi.audio_path) deleteFile(lokasi.audio_path);
        audioPath = req.files.audio[0].path;
      }
    }

    const result = await pool.query(
      `UPDATE lokasi
       SET nama = $1, deskripsi = $2, thumbnail = $3, audio_path = $4, 
           urutan = $5, kategori_id = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [nama, deskripsi, thumbnailPath, audioPath, urutan || 0, kategori_id, id]
    );

    res.json({
      success: true,
      message: 'Lokasi berhasil diupdate',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update lokasi error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate lokasi',
      error: error.message
    });
  }
};

// Delete Lokasi (Admin only)
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;

    const checkResult = await pool.query(
      'SELECT * FROM lokasi WHERE id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan'
      });
    }

    const lokasi = checkResult.rows[0];

    // Hapus file terkait
    if (lokasi.thumbnail) deleteFile(lokasi.thumbnail);
    if (lokasi.audio_path) deleteFile(lokasi.audio_path);

    await pool.query('DELETE FROM lokasi WHERE id = $1', [id]);

    res.json({
      success: true,
      message: `Lokasi "${lokasi.nama}" berhasil dihapus`
    });
  } catch (error) {
    console.error('Delete lokasi error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus lokasi',
      error: error.message
    });
  }
};

// Submit Lokasi untuk Review (Pengelola)
exports.submitForReview = async (req, res) => {
  try {
    const { id } = req.params;

    const checkResult = await pool.query(
      `SELECT l.*, s.nama as status_nama 
       FROM lokasi l
       LEFT JOIN status s ON l.status_id = s.id
       WHERE l.id = $1`,
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan'
      });
    }

    const lokasi = checkResult.rows[0];

    if (req.user.role === 'pengelola' && lokasi.created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk submit lokasi ini'
      });
    }

    if (lokasi.status_nama !== 'draft' && lokasi.status_nama !== 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Hanya lokasi dengan status draft atau rejected yang bisa di-submit'
      });
    }

    // Get pending status
    const statusResult = await pool.query("SELECT id FROM status WHERE nama = 'pending'");
    const pendingStatusId = statusResult.rows[0].id;

    await pool.query(
      'UPDATE lokasi SET status_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [pendingStatusId, id]
    );

    // Log approval
    await pool.query(
      `INSERT INTO content_approval (content_type, content_id, action, user_id)
       VALUES ('lokasi', $1, 'submit', $2)`,
      [id, req.user.id]
    );

    res.json({
      success: true,
      message: 'Lokasi berhasil di-submit untuk review'
    });
  } catch (error) {
    console.error('Submit lokasi error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal submit lokasi',
      error: error.message
    });
  }
};
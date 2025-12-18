const pool = require('../config/database');
const { createNotification } = require('./notificationController');

// Get Pending Content (Admin only)
exports.getPendingContent = async (req, res) => {
  try {
    const { content_type } = req.query;

    // Get pending lokasi
    let lokasiResult = { rows: [] };
    if (!content_type || content_type === 'lokasi') {
      lokasiResult = await pool.query(
        `SELECT l.*, 'lokasi' as content_type, k.nama as kategori_nama, u.nama as created_by_nama
         FROM lokasi l
         LEFT JOIN kategori_lokasi k ON l.kategori_id = k.id
         LEFT JOIN users u ON l.created_by = u.id
         JOIN status s ON l.status_id = s.id
         WHERE s.nama = 'pending'
         ORDER BY l.updated_at DESC`
      );
    }

    // Get pending virtual tour
    let tourResult = { rows: [] };
    if (!content_type || content_type === 'virtual_tour') {
      tourResult = await pool.query(
        `SELECT vt.*, 'virtual_tour' as content_type, l.nama as lokasi_nama, u.nama as created_by_nama
         FROM virtual_tour vt
         LEFT JOIN lokasi l ON vt.lokasi_id = l.id
         LEFT JOIN users u ON vt.created_by = u.id
         JOIN status s ON vt.status_id = s.id
         WHERE s.nama = 'pending'
         ORDER BY vt.updated_at DESC`
      );
    }

    const allPending = [...lokasiResult.rows, ...tourResult.rows];

    res.json({
      success: true,
      total: allPending.length,
      data: {
        lokasi: lokasiResult.rows,
        virtual_tour: tourResult.rows
      }
    });
  } catch (error) {
    console.error('Get pending content error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pending',
      error: error.message
    });
  }
};

// Approve Content (Admin only)
exports.approve = async (req, res) => {
  try {
    const { content_type, content_id } = req.body;

    if (!content_type || !content_id) {
      return res.status(400).json({
        success: false,
        message: 'content_type dan content_id wajib diisi'
      });
    }

    // Get published status id
    const statusResult = await pool.query("SELECT id FROM status WHERE nama = 'published'");
    const publishedStatusId = statusResult.rows[0].id;

    let tableName, contentName, createdBy;

    if (content_type === 'lokasi') {
      const checkResult = await pool.query('SELECT nama, created_by FROM lokasi WHERE id = $1', [content_id]);
      if (checkResult.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Lokasi tidak ditemukan' });
      }
      contentName = checkResult.rows[0].nama;
      createdBy = checkResult.rows[0].created_by;
      tableName = 'lokasi';
    } else if (content_type === 'virtual_tour') {
      const checkResult = await pool.query('SELECT nama, created_by FROM virtual_tour WHERE id = $1', [content_id]);
      if (checkResult.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Virtual tour tidak ditemukan' });
      }
      contentName = checkResult.rows[0].nama;
      createdBy = checkResult.rows[0].created_by;
      tableName = 'virtual_tour';
    } else {
      return res.status(400).json({ success: false, message: 'content_type tidak valid' });
    }

    // Update status
    await pool.query(
      `UPDATE ${tableName} SET status_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [publishedStatusId, content_id]
    );

    // Log approval
    await pool.query(
      `INSERT INTO content_approval (content_type, content_id, action, user_id)
       VALUES ($1, $2, 'approve', $3)`,
      [content_type, content_id, req.user.id]
    );

    // Kirim notifikasi ke pengelola
    if (createdBy) {
      await createNotification(
        createdBy,
        'Konten Disetujui',
        `${content_type === 'lokasi' ? 'Lokasi' : 'Virtual tour'} "${contentName}" telah disetujui dan dipublikasikan.`,
        'approval'
      );
    }

    res.json({
      success: true,
      message: `${content_type === 'lokasi' ? 'Lokasi' : 'Virtual tour'} "${contentName}" berhasil disetujui`
    });
  } catch (error) {
    console.error('Approve content error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menyetujui konten',
      error: error.message
    });
  }
};

// Reject Content (Admin only)
exports.reject = async (req, res) => {
  try {
    const { content_type, content_id, catatan } = req.body;

    if (!content_type || !content_id) {
      return res.status(400).json({
        success: false,
        message: 'content_type dan content_id wajib diisi'
      });
    }

    // Get rejected status id
    const statusResult = await pool.query("SELECT id FROM status WHERE nama = 'rejected'");
    const rejectedStatusId = statusResult.rows[0].id;

    let tableName, contentName, createdBy;

    if (content_type === 'lokasi') {
      const checkResult = await pool.query('SELECT nama, created_by FROM lokasi WHERE id = $1', [content_id]);
      if (checkResult.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Lokasi tidak ditemukan' });
      }
      contentName = checkResult.rows[0].nama;
      createdBy = checkResult.rows[0].created_by;
      tableName = 'lokasi';
    } else if (content_type === 'virtual_tour') {
      const checkResult = await pool.query('SELECT nama, created_by FROM virtual_tour WHERE id = $1', [content_id]);
      if (checkResult.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Virtual tour tidak ditemukan' });
      }
      contentName = checkResult.rows[0].nama;
      createdBy = checkResult.rows[0].created_by;
      tableName = 'virtual_tour';
    } else {
      return res.status(400).json({ success: false, message: 'content_type tidak valid' });
    }

    // Update status
    await pool.query(
      `UPDATE ${tableName} SET status_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [rejectedStatusId, content_id]
    );

    // Log rejection
    await pool.query(
      `INSERT INTO content_approval (content_type, content_id, action, catatan, user_id)
       VALUES ($1, $2, 'reject', $3, $4)`,
      [content_type, content_id, catatan, req.user.id]
    );

    // Kirim notifikasi ke pengelola
    if (createdBy) {
      await createNotification(
        createdBy,
        'Konten Ditolak',
        `${content_type === 'lokasi' ? 'Lokasi' : 'Virtual tour'} "${contentName}" ditolak. Alasan: ${catatan || 'Tidak ada catatan'}`,
        'rejection'
      );
    }

    res.json({
      success: true,
      message: `${content_type === 'lokasi' ? 'Lokasi' : 'Virtual tour'} "${contentName}" berhasil ditolak`
    });
  } catch (error) {
    console.error('Reject content error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menolak konten',
      error: error.message
    });
  }
};

// Get Approval History
exports.getHistory = async (req, res) => {
  try {
    const { content_type, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (content_type) {
      whereClause += ` AND ca.content_type = $${paramIndex}`;
      params.push(content_type);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM content_approval ca ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT ca.*, u.nama as user_nama
       FROM content_approval ca
       LEFT JOIN users u ON ca.user_id = u.id
       ${whereClause}
       ORDER BY ca.created_at DESC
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
    console.error('Get approval history error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil history approval',
      error: error.message
    });
  }
};
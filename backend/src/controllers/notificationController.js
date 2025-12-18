const pool = require('../config/database');

// Get My Notifications
exports.getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, is_read } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE user_id = $1';
    const params = [userId];
    let paramIndex = 2;

    if (is_read !== undefined) {
      whereClause += ` AND is_read = $${paramIndex}`;
      params.push(is_read === 'true');
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM user_notification ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const unreadCount = await pool.query(
      'SELECT COUNT(*) FROM user_notification WHERE user_id = $1 AND is_read = FALSE',
      [userId]
    );

    const result = await pool.query(
      `SELECT * FROM user_notification
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
      unread_count: parseInt(unreadCount.rows[0].count),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil notifikasi',
      error: error.message
    });
  }
};

// Mark as Read
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      `UPDATE user_notification
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan'
      });
    }

    res.json({
      success: true,
      message: 'Notifikasi ditandai sudah dibaca',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate notifikasi',
      error: error.message
    });
  }
};

// Mark All as Read
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await pool.query(
      'UPDATE user_notification SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
      [userId]
    );

    res.json({
      success: true,
      message: 'Semua notifikasi ditandai sudah dibaca'
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate notifikasi',
      error: error.message
    });
  }
};

// Delete Notification
exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      'DELETE FROM user_notification WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan'
      });
    }

    res.json({
      success: true,
      message: 'Notifikasi berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus notifikasi',
      error: error.message
    });
  }
};

// Create Notification (Internal use - dipanggil dari controller lain)
exports.createNotification = async (userId, judul, pesan, tipe = 'info') => {
  try {
    await pool.query(
      `INSERT INTO user_notification (user_id, judul, pesan, tipe)
       VALUES ($1, $2, $3, $4)`,
      [userId, judul, pesan, tipe]
    );
  } catch (error) {
    console.error('Create notification error:', error);
  }
};
const db = require('../config/database');
const path = require('path');

// ======================================================
// GET ALL VIRTUAL TOURS
// ======================================================
exports.getAll = async (req, res) => {
  try {
    const result = await db.query('SELECT id, nama, image_path FROM virtual_tour ORDER BY id ASC');

    res.json({
      success: true,
      message: 'Daftar virtual tour berhasil diambil',
      data: result.rows,
    });
  } catch (error) {
    console.error('Error getAllVirtualTours:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// GET ONE VIRTUAL TOUR BY ID
// ======================================================
exports.getVirtualTourById = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query('SELECT * FROM virtual_tour WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Virtual tour tidak ditemukan',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error getVirtualTourById:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// CREATE NEW VIRTUAL TOUR
// ======================================================
exports.createVirtualTour = async (req, res) => {
  try {
    const { nama_tour, deskripsi, lokasi_id } = req.body;
    // const image360 = req.file ? `/uploads/images360/${req.file.filename}` : null;
    const image360 = req.file ? `/uploads/images360/${req.file.filename}` : null;

    const result = await db.query(
      `INSERT INTO virtual_tours (nama_tour, deskripsi, lokasi_id, image_360)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nama_tour, deskripsi, lokasi_id, image360]
    );

    res.status(201).json({
      success: true,
      message: 'Virtual tour berhasil dibuat',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error createVirtualTour:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// UPDATE VIRTUAL TOUR
// ======================================================
exports.updateVirtualTour = async (req, res) => {
  const { id } = req.params;
  const { nama_tour, deskripsi, lokasi_id } = req.body;

  try {
    let image360 = null;

    if (req.file) {
      image360 = `/uploads/images360/${req.file.filename}`;
    }

    const result = await db.query(
      `
      UPDATE virtual_tours
      SET nama_tour = COALESCE($1, nama_tour),
          deskripsi = COALESCE($2, deskripsi),
          lokasi_id = COALESCE($3, lokasi_id),
          image_360 = COALESCE($4, image_360)
      WHERE id = $5
      RETURNING *
      `,
      [nama_tour, deskripsi, lokasi_id, image360, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Virtual tour tidak ditemukan',
      });
    }

    res.json({
      success: true,
      message: 'Virtual tour berhasil diperbarui',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error updateVirtualTour:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ======================================================
// DELETE VIRTUAL TOUR
// ======================================================
exports.deleteVirtualTour = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query('DELETE FROM virtual_tours WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Virtual tour tidak ditemukan',
      });
    }

    res.json({
      success: true,
      message: 'Virtual tour berhasil dihapus',
    });
  } catch (error) {
    console.error('Error deleteVirtualTour:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

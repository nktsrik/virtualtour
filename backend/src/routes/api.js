const express = require("express");
const router = express.Router();

const auth = require("../controllers/authController");
const lokasi = require("../controllers/lokasiController");
const kategori = require("../controllers/kategoriLokasiController");
const virtualTour = require("../controllers/virtualtourController");
const hotspot = require("../controllers/hotspotController");
const infoPoint = require("../controllers/infoPointController");
const media = require("../controllers/mediaGaleriController");
const favorite = require("../controllers/favoriteController");
const visit = require("../controllers/visitHistoryController");
const notif = require("../controllers/notificationController");
const status = require("../controllers/statusController");
const approval = require("../controllers/approvalController");
const kebun = require("../controllers/kebunInfoController");
const pengelola = require("../controllers/pengelolaController");

// ======================== AUTH ========================
router.post("/auth/register", auth.register);
router.post("/auth/login", auth.login);
router.get("/auth/profile", auth.getProfile);

// ======================== USER FAVORITES ========================
router.post("/favorite/:lokasiId", favorite.addFavorite);
router.delete("/favorite/:lokasiId", favorite.removeFavorite);
router.get("/favorite", favorite.getFavorites);

// ======================== LOKASI ========================
router.get("/lokasi", lokasi.getAll);
router.get("/lokasi/:id", lokasi.getById);
router.post("/lokasi", lokasi.create);
router.put("/lokasi/:id", lokasi.update);
router.delete("/lokasi/:id", lokasi.delete);

// ======================== KATEGORI LOKASI ========================
router.get("/kategori", kategori.getAll);

// ======================== VIRTUAL TOUR ========================
router.get("/tour", virtualTour.getAll);
router.get("/tour/:id", virtualTour.getById);
router.post("/tour", virtualTour.create);
router.put("/tour/:id", virtualTour.update);
router.delete("/tour/:id", virtualTour.delete);

// ======================== HOTSPOT ========================
router.get("/hotspot/:tourId", hotspot.getByTour);
router.post("/hotspot", hotspot.create);
router.delete("/hotspot/:id", hotspot.delete);

// ======================== INFO POINT ========================
router.get("/info-point/:tourId", infoPoint.getByTour);
router.post("/info-point", infoPoint.create);
router.delete("/info-point/:id", infoPoint.delete);

// ======================== MEDIA GALERI ========================
router.get("/media/:lokasiId", media.getByLokasi);
router.post("/media", media.upload);
router.delete("/media/:id", media.delete);

// ======================== VISIT HISTORY ========================
router.post("/visit/:lokasiId", visit.addVisit);
router.get("/visit", visit.getHistory);

// ======================== NOTIFIKASI ========================
router.get("/notifikasi", notif.getAll);
router.post("/notifikasi", notif.create);

// ======================== STATUS ========================
router.get("/status", status.getAll);

// ======================== APPROVAL ========================
router.get("/approval", approval.getAll);
router.post("/approval", approval.create);

// ======================== KEBUN INFO ========================
router.get("/kebun", kebun.getInfo);
router.put("/kebun", kebun.update);

// ======================== PENGELOLA ========================
router.get("/pengelola", pengelola.getAll);

module.exports = router;

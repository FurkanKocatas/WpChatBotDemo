const express = require('express');
const { pool } = require('../config/db');
const ChatLog = require('../models/ChatLog');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

// GET /api/analytics/summary — Özet istatistikler
router.get('/summary', auth, async (req, res) => {
  try {
    const [
      totalMessages,
      totalInbound,
      totalAppointments,
      pendingAppointments,
      todayMessages,
      todayAppointments,
      weeklyMessages,
    ] = await Promise.all([
      ChatLog.countDocuments(),
      ChatLog.countDocuments({ direction: 'inbound' }),
      pool.query("SELECT COUNT(*) FROM appointments WHERE status != 'iptal'"),
      pool.query("SELECT COUNT(*) FROM appointments WHERE status='beklemede'"),
      ChatLog.countDocuments({
        timestamp: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
      pool.query("SELECT COUNT(*) FROM appointments WHERE appointment_date=CURRENT_DATE AND status != 'iptal'"),
      // Son 7 günlük günlük mesaj sayıları
      ChatLog.aggregate([
        { $match: { timestamp: { $gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      totalMessages,
      totalInbound,
      totalOutbound: totalMessages - totalInbound,
      totalAppointments: parseInt(totalAppointments.rows[0].count),
      pendingAppointments: parseInt(pendingAppointments.rows[0].count),
      todayMessages,
      todayAppointments: parseInt(todayAppointments.rows[0].count),
      weeklyMessages: weeklyMessages.map(d => ({ date: d._id, count: d.count })),
    });
  } catch (err) {
    console.error('Analytics hatası:', err);
    res.status(500).json({ error: 'Analitik veriler alınamadı.' });
  }
});

// GET /api/analytics/appointments-by-date — Randevu takvimi için
router.get('/appointments-by-date', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT appointment_date::text AS date, COUNT(*) as count
       FROM appointments WHERE status != 'iptal'
       AND appointment_date >= CURRENT_DATE - INTERVAL '30 days'
       GROUP BY appointment_date ORDER BY appointment_date`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Veri alınamadı.' });
  }
});

module.exports = router;

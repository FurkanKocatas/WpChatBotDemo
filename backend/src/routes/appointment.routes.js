const express = require('express');
const { pool } = require('../config/db');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

// Yardımcı: PostgreSQL day_of_week → JS getDay() dönüşümü (1=Pzt, 7=Paz)
function getAvailableDates(weeksAhead = 2) {
  const dates = [];
  const today = new Date();
  for (let i = 1; i <= weeksAhead * 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dow = d.getDay(); // 0=Paz, 1=Pzt...
    if (dow >= 1 && dow <= 5) { // Sadece hafta içi
      dates.push(d.toISOString().split('T')[0]);
    }
  }
  return dates.slice(0, 10); // Max 10 gün
}

function getDailyBusinessSlots() {
  return ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];
}

// GET /api/appointments — Tüm randevular (admin)
router.get('/', auth, async (req, res) => {
  try {
    const { status, date } = req.query;
    let query = 'SELECT * FROM appointments WHERE 1=1';
    const params = [];
    if (status) { params.push(status); query += ` AND status=$${params.length}`; }
    if (date)   { params.push(date);   query += ` AND appointment_date=$${params.length}`; }
    query += ' ORDER BY appointment_date ASC, appointment_time ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Randevular alınamadı.' });
  }
});

// GET /api/appointments/available-dates — Müsait tarihler
router.get('/available-dates', async (req, res) => {
  const dates = getAvailableDates(3);
  res.json(dates);
});

// GET /api/appointments/available-slots?date=2024-01-15
router.get('/available-slots', async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'Tarih parametresi gerekli.' });

  try {
    const allSlots = getDailyBusinessSlots();

    // O tarihte dolu olan slotları bul
    const bookedResult = await pool.query(
      `SELECT appointment_time FROM appointments
       WHERE appointment_date=$1 AND status != 'iptal'`,
      [date]
    );
    const bookedTimes = bookedResult.rows.map(r =>
      String(r.appointment_time).substring(0, 5)
    );

    const available = allSlots.filter(slot => !bookedTimes.includes(slot));

    res.json(available);
  } catch (err) {
    res.status(500).json({ error: 'Slotlar alınamadı.' });
  }
});

// POST /api/appointments — Yeni randevu (admin veya bot)
router.post('/', async (req, res) => {
  const { customer_name, customer_phone, appointment_date, appointment_time, notes } = req.body;
  if (!customer_phone || !appointment_date || !appointment_time) {
    return res.status(400).json({ error: 'Telefon, tarih ve saat zorunludur.' });
  }
  try {
    // Çakışma kontrolü
    const conflict = await pool.query(
      `SELECT id FROM appointments
       WHERE appointment_date=$1 AND appointment_time=$2 AND status != 'iptal'`,
      [appointment_date, appointment_time]
    );
    if (conflict.rows.length > 0) {
      return res.status(409).json({ error: 'Bu saat dolu. Lütfen başka bir saat seçin.' });
    }

    const result = await pool.query(
      `INSERT INTO appointments (customer_name, customer_phone, appointment_date, appointment_time, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [customer_name, customer_phone, appointment_date, appointment_time, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Randevu oluşturulamadı.' });
  }
});

// PUT /api/appointments/:id — Güncelle (admin)
router.put('/:id', auth, async (req, res) => {
  const { customer_name, appointment_date, appointment_time, status, notes } = req.body;
  try {
    const result = await pool.query(
      `UPDATE appointments SET
        customer_name    = COALESCE($1, customer_name),
        appointment_date = COALESCE($2, appointment_date),
        appointment_time = COALESCE($3, appointment_time),
        status           = COALESCE($4, status),
        notes            = COALESCE($5, notes),
        updated_at       = NOW()
       WHERE id=$6 RETURNING *`,
      [customer_name, appointment_date, appointment_time, status, notes, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Randevu bulunamadı.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Güncelleme yapılamadı.' });
  }
});

// DELETE /api/appointments/:id (iptal et)
router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query(
      "UPDATE appointments SET status='iptal', updated_at=NOW() WHERE id=$1",
      [req.params.id]
    );
    res.json({ message: 'Randevu iptal edildi.' });
  } catch (err) {
    res.status(500).json({ error: 'İptal işlemi yapılamadı.' });
  }
});

module.exports = router;

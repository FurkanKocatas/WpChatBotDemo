const express = require('express');
const { pool } = require('../config/db');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

// GET /api/modules — Tüm modüller
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM modules ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Modüller alınamadı.' });
  }
});

// PUT /api/modules/:name — Modül aç/kapa
router.put('/:name', auth, async (req, res) => {
  const { is_enabled, config } = req.body;
  try {
    const result = await pool.query(
      `UPDATE modules SET
        is_enabled = COALESCE($1, is_enabled),
        config     = COALESCE($2, config),
        updated_at = NOW()
       WHERE name=$3 RETURNING *`,
      [is_enabled, config ? JSON.stringify(config) : null, req.params.name]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Modül bulunamadı.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Modül güncellenemedi.' });
  }
});

module.exports = router;

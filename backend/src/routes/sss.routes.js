const express = require('express');
const { pool } = require('../config/db');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

// GET /api/sss — Tüm SSS listesi
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM sss_items ORDER BY priority DESC, id ASC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'SSS listesi alınamadı.' });
  }
});

// GET /api/sss/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM sss_items WHERE id=$1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Kayıt bulunamadı.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Sunucu hatası.' });
  }
});

// POST /api/sss — Yeni SSS ekle
router.post('/', auth, async (req, res) => {
  const { keywords, question, answer, priority } = req.body;
  if (!keywords || !question || !answer) {
    return res.status(400).json({ error: 'Anahtar kelimeler, soru ve cevap zorunludur.' });
  }
  const kw = Array.isArray(keywords)
    ? keywords
    : keywords.split(',').map(k => k.trim().toLowerCase());
  try {
    const result = await pool.query(
      `INSERT INTO sss_items (keywords, question, answer, priority)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [kw, question, answer, priority || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'SSS eklenemedi.' });
  }
});

// PUT /api/sss/:id — Güncelle
router.put('/:id', auth, async (req, res) => {
  const { keywords, question, answer, priority, is_active } = req.body;
  const kw = keywords
    ? (Array.isArray(keywords) ? keywords : keywords.split(',').map(k => k.trim().toLowerCase()))
    : undefined;
  try {
    const result = await pool.query(
      `UPDATE sss_items SET
        keywords   = COALESCE($1, keywords),
        question   = COALESCE($2, question),
        answer     = COALESCE($3, answer),
        priority   = COALESCE($4, priority),
        is_active  = COALESCE($5, is_active),
        updated_at = NOW()
       WHERE id=$6 RETURNING *`,
      [kw, question, answer, priority, is_active, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Kayıt bulunamadı.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Güncelleme yapılamadı.' });
  }
});

// DELETE /api/sss/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM sss_items WHERE id=$1', [req.params.id]);
    res.json({ message: 'SSS başarıyla silindi.' });
  } catch (err) {
    res.status(500).json({ error: 'Silme işlemi yapılamadı.' });
  }
});

module.exports = router;

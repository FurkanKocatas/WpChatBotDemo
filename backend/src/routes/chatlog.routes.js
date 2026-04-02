const express = require('express');
const ChatLog = require('../models/ChatLog');
const auth = require('../middleware/auth.middleware');
const gdpr = require('../middleware/gdpr.middleware');

const router = express.Router();

// GET /api/chatlogs/conversations — Telefon bazlı son konuşmalar
router.get('/conversations', auth, gdpr, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const phone = req.query.phone;
    const skip = (page - 1) * limit;

    const filter = {};
    if (phone) {
      const digits = String(phone).replace(/\D/g, '');
      if (digits) filter.phone = { $regex: digits.slice(-4) };
    }

    const [conversations, totalResult] = await Promise.all([
      ChatLog.aggregate([
        { $match: filter },
        { $sort: { timestamp: -1 } },
        {
          $group: {
            _id: '$phone',
            phone: { $first: '$phone' },
            lastMessage: { $first: '$message' },
            lastDirection: { $first: '$direction' },
            lastTimestamp: { $first: '$timestamp' },
            totalMessages: { $sum: 1 },
          },
        },
        { $sort: { lastTimestamp: -1 } },
        { $skip: skip },
        { $limit: limit },
      ]),
      ChatLog.aggregate([
        { $match: filter },
        { $group: { _id: '$phone' } },
        { $count: 'total' },
      ]),
    ]);

    const total = totalResult[0]?.total || 0;

    res.json({
      conversations,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Konuşma listesi alınamadı.' });
  }
});

// GET /api/chatlogs — Sohbet kayıtları (sayfalandırmalı)
router.get('/', auth, gdpr, async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 50;
    const phone = req.query.phone;
    const skip  = (page - 1) * limit;

    const filter = {};
    if (phone) filter.phone = { $regex: phone.replace(/\D/g, '').slice(-4) };

    const [logs, total] = await Promise.all([
      ChatLog.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limit).lean(),
      ChatLog.countDocuments(filter),
    ]);

    res.json({
      logs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Sohbet kayıtları alınamadı.' });
  }
});

// GET /api/chatlogs/phone/:phone — Belirli telefona ait geçmiş
router.get('/phone/:phone', auth, async (req, res) => {
  try {
    const logs = await ChatLog
      .find({ phone: req.params.phone })
      .sort({ timestamp: 1 })
      .limit(200)
      .lean();
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Sohbet geçmişi alınamadı.' });
  }
});

// DELETE /api/chatlogs/retention — KVKK veri silme
router.delete('/retention', auth, async (req, res) => {
  const days = parseInt(process.env.DATA_RETENTION_DAYS || '365');
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  try {
    const result = await ChatLog.deleteMany({ timestamp: { $lt: cutoff } });
    res.json({ message: `${result.deletedCount} kayıt silindi.`, cutoffDate: cutoff });
  } catch (err) {
    res.status(500).json({ error: 'Silme işlemi yapılamadı.' });
  }
});

module.exports = router;

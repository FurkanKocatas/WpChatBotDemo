const express = require('express');
const chatbotService = require('../services/chatbot.service');
const whatsappService = require('../services/whatsapp.service');
const auth = require('../middleware/auth.middleware');
const ChatLog = require('../models/ChatLog');

const router = express.Router();

// POST /api/webhook/test — Lokal test (Meta'ya mesaj göndermez)
router.post('/test', auth, async (req, res) => {
  if (process.env.ALLOW_WEBHOOK_TEST !== 'true') {
    return res.status(403).json({ error: 'Lokal test endpointi devre dışı.' });
  }

  try {
    const from = String(req.body?.from || '').replace(/\D/g, '');
    const text = String(req.body?.text || '').trim();

    if (!from || from.length < 10) {
      return res.status(400).json({ error: 'Geçerli bir from numarası zorunludur.' });
    }

    if (!text) {
      return res.status(400).json({ error: 'text alanı zorunludur.' });
    }

    const wamid = `local-${Date.now()}`;
    const reply = await chatbotService.processMessage(from, text, wamid);

    // Bot cevabını outbound olarak logla
    if (reply) {
      await whatsappService.logOutboundMessage(from, reply);
    }

    return res.json({
      ok: true,
      mode: 'local-test',
      from,
      text,
      reply,
    });
  } catch (err) {
    console.error('Lokal test hatası:', err);
    return res.status(500).json({ error: 'Lokal test işlenemedi.' });
  }
});

// GET /api/webhook — Meta webhook doğrulama
router.get('/', (req, res) => {
  const mode      = req.query['hub.mode'];
  const token     = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log('✅ WhatsApp Webhook doğrulandı.');
    return res.status(200).send(challenge);
  }
  res.status(403).json({ error: 'Doğrulama başarısız.' });
});

// POST /api/webhook — Gelen WhatsApp mesajları
router.post('/', async (req, res) => {
  // Meta API 200 beklediği için hemen yanıt ver
  res.sendStatus(200);

  try {
    const body = req.body;
    if (body.object !== 'whatsapp_business_account') {
      console.warn('Webhook payload atlandı: object alanı beklenen formatta değil.');
      return;
    }

    for (const entry of body.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value;
        if (!value.messages || value.messages.length === 0) {
          console.warn('Webhook payload atlandı: messages alanı boş.');
          continue;
        }

        for (const message of value.messages) {
          if (message.type !== 'text') continue;

          const from = message.from;           // Gönderenin telefon numarası
          const text = message.text?.body || '';
          const wamid = message.id;

          console.log(`📨 Gelen mesaj [${from}]: ${text}`);

          // Chatbot servisini çağır ve yanıt oluştur
          const reply = await chatbotService.processMessage(from, text, wamid);

          if (reply) {
            await whatsappService.sendMessage(from, reply);
          }
        }
      }
    }
  } catch (err) {
    console.error('Webhook işleme hatası:', err);
  }
});

module.exports = router;

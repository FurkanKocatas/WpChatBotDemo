const axios = require('axios');
const ChatLog = require('../models/ChatLog');

const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v18.0';
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const TOKEN = process.env.WHATSAPP_TOKEN;

const BASE_URL = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;

/**
 * WhatsApp üzerinden metin mesajı gönderir
 * @param {string} to - Alıcı telefon numarası (uluslararası format, + olmadan)
 * @param {string} text - Gönderilecek metin
 */
async function sendMessage(to, text) {
  try {
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: { preview_url: false, body: text },
    };

    const response = await axios.post(BASE_URL, payload, {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    const wamid = response.data?.messages?.[0]?.id;

    // Giden mesajı logla
    await ChatLog.create({
      phone: to,
      direction: 'outbound',
      message: text,
      wamid,
    });

    console.log(`📤 Gönderildi [${to}]: ${text.substring(0, 60)}...`);
    return wamid;
  } catch (err) {
    const errorData = err.response?.data || err.message;
    console.error('WhatsApp mesaj gönderme hatası:', JSON.stringify(errorData, null, 2));
    throw err;
  }
}

/**
 * WhatsApp interactive list mesajı gönderir (menü)
 * @param {string} to
 * @param {string} headerText
 * @param {string} bodyText
 * @param {Array} rows - [{id, title, description}]
 */
async function sendListMessage(to, headerText, bodyText, rows) {
  try {
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'interactive',
      interactive: {
        type: 'list',
        header: { type: 'text', text: headerText },
        body: { text: bodyText },
        action: {
          button: 'Seç',
          sections: [{
            title: 'Seçenekler',
            rows: rows.map(r => ({
              id: r.id,
              title: r.title,
              description: r.description || '',
            })),
          }],
        },
      },
    };

    await axios.post(BASE_URL, payload, {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    // Liste mesajı başarısız olursa düz metin gönder
    console.warn('Liste mesajı gönderilemedi, düz metin gönderiliyor...');
    await sendMessage(to, bodyText);
  }
}

/**
 * Gelen mesajı logla
 */
async function logInboundMessage(phone, text, wamid) {
  await ChatLog.create({
    phone,
    direction: 'inbound',
    message: text,
    wamid,
  });
}

/**
 * Bot cevabını outbound olarak loglar (Meta'ya göndermeden)
 */
async function logOutboundMessage(phone, text) {
  await ChatLog.create({
    phone,
    direction: 'outbound',
    message: text,
    wamid: `local-out-${Date.now()}`,
  });
}

module.exports = { sendMessage, sendListMessage, logInboundMessage, logOutboundMessage };

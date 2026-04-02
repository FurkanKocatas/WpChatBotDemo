/**
 * Yapay Zeka Modülü — STUB (Devre Dışı)
 *
 * Bu modül şu an aktif değildir.
 * OpenAI uyumlu bir arayüz sağlar.
 * Aktifleştirmek için:
 *   1. OPENAI_API_KEY .env dosyasına ekleyin
 *   2. Modules tablosunda ai modülünü aktif edin
 *   3. Aşağıdaki gerçek implementasyonu uncomment edin
 */

const AI_ENABLED = process.env.AI_MODULE_ENABLED === 'true';

/**
 * @param {string} userMessage - Kullanıcının mesajı
 * @param {Array}  history     - Önceki mesajlar [{role, content}]
 * @returns {string|null}      - AI yanıtı veya null (devre dışı ise)
 */
async function getAIResponse(userMessage, history = []) {
  if (!AI_ENABLED) {
    console.log('🤖 AI Modülü devre dışı — stub yanıt döndürülüyor.');
    return null; // null döndürerek fallback mesajına geçilir
  }

  // ── GERÇEK IMPLEMENTASYON (aktif edildiğinde) ──────────────
  // const axios = require('axios');
  // const response = await axios.post('https://api.openai.com/v1/chat/completions', {
  //   model: 'gpt-4o-mini',
  //   messages: [
  //     {
  //       role: 'system',
  //       content: 'Sen yardımcı bir müşteri hizmetleri asistanısın. Kısa ve net yanıtlar ver.',
  //     },
  //     ...history,
  //     { role: 'user', content: userMessage },
  //   ],
  //   max_tokens: 500,
  //   temperature: 0.7,
  // }, {
  //   headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
  // });
  // return response.data.choices[0].message.content;
  // ──────────────────────────────────────────────────────────

  return null;
}

module.exports = { getAIResponse, AI_ENABLED };

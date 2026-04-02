const { pool } = require('../config/db');
const whatsappService = require('./whatsapp.service');
const aiService = require('./ai.service');
const ConversationState = require('../models/ConversationState');

function normalizeTR(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

function formatDateTR(dateStr) {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function getMenuMessage() {
  return [
    'Merhaba. Size nasil yardimci olabilirim?',
    '',
    '1) SSS',
    '2) Randevu Al',
    '3) Iletisim Bilgileri',
    '',
    'Lutfen 1, 2 veya 3 yazin.',
  ].join('\n');
}

function getContactMessage() {
  const phone = process.env.CONTACT_PHONE || '+90 212 000 0000';
  const address = process.env.CONTACT_ADDRESS || 'Adres bilgisi paylasilmadi.';
  return [
    'Iletisim Bilgileri',
    '',
    `Telefon: ${phone}`,
    `Adres: ${address}`,
    'Calisma Saatleri: 10:00 - 19:00',
  ].join('\n');
}

function getDailyBusinessSlots() {
  return ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];
}

function getAvailableDates(maxDays = 10) {
  const dates = [];
  const today = new Date();

  for (let i = 1; dates.length < maxDays && i <= 30; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const day = d.getDay();
    if (day >= 1 && day <= 5) {
      dates.push(d.toISOString().split('T')[0]);
    }
  }

  return dates;
}

async function getAvailableSlots(date) {
  const allSlots = getDailyBusinessSlots();
  const booked = await pool.query(
    `SELECT appointment_time
     FROM appointments
     WHERE appointment_date = $1 AND status != 'iptal'`,
    [date]
  );

  const bookedTimes = new Set(booked.rows.map((r) => String(r.appointment_time).substring(0, 5)));
  return allSlots.filter((slot) => !bookedTimes.has(slot));
}

async function getModules() {
  const result = await pool.query('SELECT name, is_enabled FROM modules');
  const modules = { sss: true, appointment: true, ai: false };
  result.rows.forEach((row) => {
    modules[row.name] = row.is_enabled;
  });
  return modules;
}

async function searchSSS(normalizedText) {
  const result = await pool.query('SELECT keywords, answer FROM sss_items WHERE is_active = true ORDER BY priority DESC');

  for (const row of result.rows) {
    const matched = (row.keywords || []).some((kw) => normalizedText.includes(normalizeTR(kw)));
    if (matched) {
      return row.answer;
    }
  }

  return null;
}

async function startAppointmentFlow(phone) {
  await ConversationState.findOneAndUpdate(
    { phone },
    { phone, state: 'awaiting_name', data: {}, updatedAt: new Date() },
    { upsert: true, new: true }
  );

  return 'Randevu olusturalim. Lutfen adinizi ve soyadinizi yazin. (Iptal icin: iptal)';
}

async function handleAppointmentFlow(phone, rawText, normalizedText, state) {
  if (state.state === 'awaiting_name') {
    const name = rawText.trim();
    if (name.length < 3) {
      return 'Lutfen gecerli bir ad soyad yazin. Ornek: Ali Veli';
    }

    const dates = getAvailableDates(10);
    if (dates.length === 0) {
      await ConversationState.findOneAndUpdate(
        { phone },
        { state: 'idle', data: {}, updatedAt: new Date() },
        { upsert: true }
      );
      return 'Su an uygun tarih bulunamadi. Lutfen daha sonra tekrar deneyin.';
    }

    await ConversationState.findOneAndUpdate(
      { phone },
      { state: 'awaiting_date', data: { name }, updatedAt: new Date() },
      { upsert: true }
    );

    const dateList = dates.map((d, i) => `${i + 1}) ${formatDateTR(d)}`).join('\n');
    return `Merhaba ${name}. Lutfen tarih secin:\n\n${dateList}`;
  }

  if (state.state === 'awaiting_date') {
    const dates = getAvailableDates(10);
    const choice = Number.parseInt(normalizedText, 10);
    if (Number.isNaN(choice) || choice < 1 || choice > dates.length) {
      return `Lutfen 1-${dates.length} arasinda bir tarih numarasi secin.`;
    }

    const selectedDate = dates[choice - 1];
    const slots = await getAvailableSlots(selectedDate);

    if (!slots.length) {
      return 'Secilen tarihte bos saat kalmadi. Lutfen farkli bir tarih secin.';
    }

    await ConversationState.findOneAndUpdate(
      { phone },
      { state: 'awaiting_time', data: { ...state.data, date: selectedDate }, updatedAt: new Date() },
      { upsert: true }
    );

    const slotList = slots.map((s, i) => `${i + 1}) ${s}`).join('\n');
    return `${formatDateTR(selectedDate)} icin bos saatler:\n\n${slotList}`;
  }

  if (state.state === 'awaiting_time') {
    const selectedDate = state.data?.date;
    const name = state.data?.name;

    if (!selectedDate || !name) {
      await ConversationState.findOneAndUpdate(
        { phone },
        { state: 'idle', data: {}, updatedAt: new Date() },
        { upsert: true }
      );
      return `Islem sifirlandi.\n\n${getMenuMessage()}`;
    }

    const slots = await getAvailableSlots(selectedDate);
    const choice = Number.parseInt(normalizedText, 10);
    if (Number.isNaN(choice) || choice < 1 || choice > slots.length) {
      return `Lutfen 1-${slots.length} arasinda bir saat numarasi secin.`;
    }

    const selectedTime = slots[choice - 1];

    const conflict = await pool.query(
      `SELECT id FROM appointments
       WHERE appointment_date = $1 AND appointment_time = $2 AND status != 'iptal'`,
      [selectedDate, selectedTime]
    );

    if (conflict.rows.length > 0) {
      return 'Bu saat az once doldu. Lutfen listeden baska bir saat secin.';
    }

    await pool.query(
      `INSERT INTO appointments (customer_name, customer_phone, appointment_date, appointment_time)
       VALUES ($1, $2, $3, $4)`,
      [name, phone, selectedDate, selectedTime]
    );

    await ConversationState.findOneAndUpdate(
      { phone },
      { state: 'idle', data: {}, updatedAt: new Date() },
      { upsert: true }
    );

    return [
      'Randevunuz olusturuldu.',
      `Ad Soyad: ${name}`,
      `Tarih: ${formatDateTR(selectedDate)}`,
      `Saat: ${selectedTime}`,
      `Telefon: ${phone}`,
    ].join('\n');
  }

  await ConversationState.findOneAndUpdate(
    { phone },
    { state: 'idle', data: {}, updatedAt: new Date() },
    { upsert: true }
  );
  return getMenuMessage();
}

async function processMessage(phone, text, wamid) {
  await whatsappService.logInboundMessage(phone, text, wamid);

  const raw = String(text || '').trim();
  const normalized = normalizeTR(raw);

  const exitKeywords = ['iptal', 'vazgec', 'cikis', 'dur', 'ana menu', 'menu'];
  if (exitKeywords.includes(normalized)) {
    await ConversationState.findOneAndUpdate(
      { phone },
      { state: 'idle', data: {}, updatedAt: new Date() },
      { upsert: true }
    );
    return `Islem iptal edildi.\n\n${getMenuMessage()}`;
  }

  const activeState = await ConversationState.findOne({ phone });
  if (activeState && activeState.state !== 'idle') {
    return handleAppointmentFlow(phone, raw, normalized, activeState);
  }

  const modules = await getModules();

  const greetings = ['merhaba', 'selam', 'selamun aleykum', 'sa', 'slm', 'mrb', 'aleykum selam'];
  if (greetings.some((g) => normalized === g || normalized.startsWith(`${g} `))) {
    return getMenuMessage();
  }

  if (normalized === '1') {
    if (!modules.sss) return `SSS modulu aktif degil.\n\n${getMenuMessage()}`;

    const list = await pool.query(
      'SELECT question FROM sss_items WHERE is_active = true ORDER BY priority DESC LIMIT 8'
    );

    if (!list.rows.length) {
      return `SSS kaydi bulunmuyor.\n\n${getMenuMessage()}`;
    }

    const lines = list.rows.map((r, i) => `${i + 1}) ${r.question}`).join('\n');
    return `SSS basliklari:\n\n${lines}\n\nSorunuzu dogrudan yazabilirsiniz.`;
  }

  if (normalized === '2') {
    if (!modules.appointment) return `Randevu modulu aktif degil.\n\n${getMenuMessage()}`;
    return startAppointmentFlow(phone);
  }

  if (normalized === '3') {
    return getContactMessage();
  }

  if (modules.appointment && (normalized.includes('randevu') || normalized === 'randevu almak istiyorum')) {
    return startAppointmentFlow(phone);
  }

  const contactKeywords = ['iletisim', 'telefon', 'adres', 'ulasim', 'nerede'];
  if (contactKeywords.some((k) => normalized.includes(k))) {
    return getContactMessage();
  }

  if (modules.sss) {
    const sssAnswer = await searchSSS(normalized);
    if (sssAnswer) return sssAnswer;
  }

  if (modules.ai) {
    const aiResponse = await aiService.getAIResponse(raw);
    if (aiResponse) return aiResponse;
  }

  return `Mesajinizi anlayamadim.\n\n${getMenuMessage()}`;
}

module.exports = {
  processMessage,
};

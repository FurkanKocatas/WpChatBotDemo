require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { connectPostgres, runMigrations } = require('./config/db');
const { connectMongo } = require('./config/db');

const authRoutes = require('./routes/auth.routes');
const whatsappRoutes = require('./routes/whatsapp.routes');
const sssRoutes = require('./routes/sss.routes');
const appointmentRoutes = require('./routes/appointment.routes');
const chatlogRoutes = require('./routes/chatlog.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const moduleRoutes = require('./routes/module.routes');

const app = express();
const PORT = process.env.PORT || 3001;

function validateSecurityConfig() {
  const secret = process.env.JWT_SECRET || '';
  const weakSecrets = new Set([
    'your_jwt_secret_here',
    'gizli_anahtar_degistirin_1234',
    'wpchatbot_local_development_secret_change_me',
    'changeme',
    'password',
  ]);

  if (!secret || secret.length < 32 || weakSecrets.has(secret)) {
    throw new Error('JWT_SECRET en az 32 karakter olmalı ve zayıf varsayılan değer kullanmamalıdır.');
  }
}

validateSecurityConfig();

// ── Güvenlik Middleware ───────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// ── Rate Limiting ─────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 200,
  message: { error: 'Çok fazla istek gönderildi. Lütfen bekleyin.' },
});
app.use('/api/', limiter);

// ── Parser ────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/webhook',      whatsappRoutes);
app.use('/api/sss',          sssRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/chatlogs',     chatlogRoutes);
app.use('/api/analytics',    analyticsRoutes);
app.use('/api/modules',      moduleRoutes);

// ── Sağlık Kontrolü ───────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── 404 Handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint bulunamadı.' });
});

// ── Global Error Handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Hata:', err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Sunucu hatası oluştu.',
  });
});

// ── Başlatma ─────────────────────────────────────────────────
async function start() {
  try {
    await connectPostgres();
    await runMigrations();
    await connectMongo();
    app.listen(PORT, () => {
      console.log(`✅ WPChatbot Backend çalışıyor: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Başlatma hatası:', err);
    process.exit(1);
  }
}

start();

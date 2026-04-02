const { Pool } = require('pg');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// ── PostgreSQL Pool ───────────────────────────────────────────
const pool = new Pool({
  host:     process.env.POSTGRES_HOST     || 'localhost',
  port:     parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB       || 'wpchatbot',
  user:     process.env.POSTGRES_USER     || 'wpchatbot_user',
  password: process.env.POSTGRES_PASSWORD || 'password',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function withRetry(taskName, task, attempts = 10, delayMs = 3000) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      console.warn(`⚠️ ${taskName} başarısız oldu (${attempt}/${attempts}): ${error.message}`);

      if (attempt < attempts) {
        await wait(delayMs);
      }
    }
  }

  throw lastError;
}

async function connectPostgres() {
  await withRetry('PostgreSQL bağlantısı', async () => {
    const client = await pool.connect();
    console.log('✅ PostgreSQL bağlantısı kuruldu.');
    client.release();
  });
}

async function runMigrations() {
  const migrationPath = path.join(__dirname, '../migrations/001_init.sql');
  const sql = fs.readFileSync(migrationPath, 'utf-8');
  await withRetry('Migration çalıştırma', async () => {
    await pool.query(sql);
    console.log('✅ Veritabanı migration\'ları çalıştırıldı.');
  });
}

// ── MongoDB ───────────────────────────────────────────────────
async function connectMongo() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/wpchatbot_logs';
  await withRetry('MongoDB bağlantısı', async () => {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log('✅ MongoDB bağlantısı kuruldu.');
  });
}

module.exports = { pool, connectPostgres, runMigrations, connectMongo };

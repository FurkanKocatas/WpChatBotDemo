const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { connectPostgres, runMigrations } = require('../config/db');
const { connectMongo } = require('../config/db');

async function seed() {
  await connectPostgres();
  await runMigrations();
  await connectMongo();

  // Admin kullanıcısını oluştur
  const adminUsername = process.env.SEED_ADMIN_USERNAME || 'admin';
  const adminPassword = 'admin123';

  const existing = await pool.query('SELECT id FROM admin_users WHERE username=$1', [adminUsername]);
  if (existing.rows.length === 0) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await pool.query(
      'INSERT INTO admin_users (username, password_hash, full_name) VALUES ($1, $2, $3)',
      [adminUsername, hash, 'Sistem Yöneticisi']
    );
    console.log(`✅ Admin oluşturuldu. Kullanıcı: ${adminUsername}`);
    console.log(`🔐 Admin şifresi: ${adminPassword}`);
  } else {
    console.log('ℹ️  Admin kullanıcısı zaten mevcut.');
  }

  process.exit(0);
}

seed().catch(err => {
  console.error('Seed hatası:', err);
  process.exit(1);
});

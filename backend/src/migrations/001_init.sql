-- ============================================================
-- WPChatbot — PostgreSQL Başlangıç Şeması
-- ============================================================

-- Admin Kullanıcıları
CREATE TABLE IF NOT EXISTS admin_users (
  id         SERIAL PRIMARY KEY,
  username   VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name  VARCHAR(200),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- SSS (Sıkça Sorulan Sorular)
CREATE TABLE IF NOT EXISTS sss_items (
  id         SERIAL PRIMARY KEY,
  keywords   TEXT[]    NOT NULL,
  question   TEXT      NOT NULL,
  answer     TEXT      NOT NULL,
  priority   INTEGER   DEFAULT 0,
  is_active  BOOLEAN   DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Randevular
CREATE TABLE IF NOT EXISTS appointments (
  id               SERIAL PRIMARY KEY,
  customer_name    VARCHAR(255),
  customer_phone   VARCHAR(50)  NOT NULL,
  appointment_date DATE         NOT NULL,
  appointment_time TIME         NOT NULL,
  status           VARCHAR(50)  DEFAULT 'beklemede',
  notes            TEXT,
  created_at       TIMESTAMP    DEFAULT NOW(),
  updated_at       TIMESTAMP    DEFAULT NOW()
);

-- Modüller
CREATE TABLE IF NOT EXISTS modules (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100) UNIQUE NOT NULL,
  display_name VARCHAR(200),
  is_enabled   BOOLEAN DEFAULT true,
  config       JSONB   DEFAULT '{}',
  updated_at   TIMESTAMP DEFAULT NOW()
);

-- Randevu Slotları (aktif iş günleri ve saatler)
CREATE TABLE IF NOT EXISTS appointment_slots (
  id          SERIAL PRIMARY KEY,
  day_of_week INTEGER NOT NULL, -- 1=Pazartesi, 5=Cuma
  start_time  TIME    NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  is_active   BOOLEAN DEFAULT true
);

-- ============================================================
-- Varsayılan Veriler
-- ============================================================

-- Modüller
INSERT INTO modules (name, display_name, is_enabled) VALUES
  ('sss',         'SSS Modülü',           true),
  ('appointment',  'Randevu Modülü',       true),
  ('ai',           'Yapay Zeka Modülü',    false)
ON CONFLICT (name) DO NOTHING;

-- Varsayılan SSS soruları
INSERT INTO sss_items (keywords, question, answer, priority) VALUES
  (ARRAY['merhaba', 'selam', 'hello', 'hey'],
   'Merhaba',
   '👋 Merhaba! Size nasıl yardımcı olabilirim? Menümüzden seçim yapabilirsiniz:

1️⃣ SSS - Sık sorulan sorular
2️⃣ Randevu - Randevu almak için
3️⃣ Yardım - İletişim bilgileri

Bir seçenek yazın veya sorunuzu belirtin.',
   10),

  (ARRAY['çalışma saatleri', 'saat', 'ne zaman', 'açık'],
   'Çalışma Saatleri Nelerdir?',
   '🕐 Çalışma saatlerimiz:
Pazartesi - Cuma: 09:00 - 18:00
Cumartesi: 10:00 - 14:00
Pazar: Kapalı',
   9),

  (ARRAY['iletişim', 'telefon', 'adres', 'ulaşım'],
   'İletişim Bilgileri',
   '📞 Bize ulaşın:
Telefon: +90 212 000 0000
E-posta: info@sirket.com
Adres: Örnek Mahallesi, Örnek Sokak No:1, İstanbul',
   8),

  (ARRAY['fiyat', 'ücret', 'maliyet', 'ne kadar'],
   'Fiyatlar Hakkında',
   '💰 Fiyatlarımız hakkında bilgi almak için lütfen bizimle iletişime geçin veya web sitemizi ziyaret edin: www.sirket.com/fiyatlar',
   7),

  (ARRAY['iptal', 'randevu iptal', 'vazgeçmek'],
   'Randevu İptali',
   '❌ Randevunuzu iptal etmek için lütfen en az 24 saat önceden bizi arayın: +90 212 000 0000',
   6)

ON CONFLICT DO NOTHING;

-- Varsayılan randevu slotları (Pzt-Cum, 09:00-17:00, 30dk)
INSERT INTO appointment_slots (day_of_week, start_time, duration_minutes) VALUES
  (1, '09:00', 30), (1, '09:30', 30), (1, '10:00', 30), (1, '10:30', 30),
  (1, '11:00', 30), (1, '11:30', 30), (1, '13:00', 30), (1, '13:30', 30),
  (1, '14:00', 30), (1, '14:30', 30), (1, '15:00', 30), (1, '15:30', 30),
  (1, '16:00', 30), (1, '16:30', 30), (1, '17:00', 30),
  (2, '09:00', 30), (2, '09:30', 30), (2, '10:00', 30), (2, '10:30', 30),
  (2, '11:00', 30), (2, '11:30', 30), (2, '13:00', 30), (2, '13:30', 30),
  (2, '14:00', 30), (2, '14:30', 30), (2, '15:00', 30), (2, '15:30', 30),
  (2, '16:00', 30), (2, '16:30', 30), (2, '17:00', 30),
  (3, '09:00', 30), (3, '09:30', 30), (3, '10:00', 30), (3, '10:30', 30),
  (3, '11:00', 30), (3, '11:30', 30), (3, '13:00', 30), (3, '13:30', 30),
  (3, '14:00', 30), (3, '14:30', 30), (3, '15:00', 30), (3, '15:30', 30),
  (3, '16:00', 30), (3, '16:30', 30), (3, '17:00', 30),
  (4, '09:00', 30), (4, '09:30', 30), (4, '10:00', 30), (4, '10:30', 30),
  (4, '11:00', 30), (4, '11:30', 30), (4, '13:00', 30), (4, '13:30', 30),
  (4, '14:00', 30), (4, '14:30', 30), (4, '15:00', 30), (4, '15:30', 30),
  (4, '16:00', 30), (4, '16:30', 30), (4, '17:00', 30),
  (5, '09:00', 30), (5, '09:30', 30), (5, '10:00', 30), (5, '10:30', 30),
  (5, '11:00', 30), (5, '11:30', 30), (5, '13:00', 30), (5, '13:30', 30),
  (5, '14:00', 30), (5, '14:30', 30), (5, '15:00', 30), (5, '15:30', 30),
  (5, '16:00', 30), (5, '16:30', 30), (5, '17:00', 30)
ON CONFLICT DO NOTHING;

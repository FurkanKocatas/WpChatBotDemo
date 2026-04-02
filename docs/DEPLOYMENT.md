# WPChatbot Deployment Guide

## 1. Gereksinimler
- Docker + Docker Compose
- En az 2 GB RAM

## 2. Tek Komutla Docker Başlatma (Önerilen)

Proje kökünde şu komutu çalıştırın:

```powershell
./start-docker.ps1
```

Eğer daha önce eski şifrelerle oluşmuş Docker volume'lar varsa bir kez veri sıfırlayıp temiz kurulum yapın:

```powershell
./start-docker.ps1 -ResetData
```

Bu script otomatik olarak `.env.docker` dosyasını oluşturur/günceller, güçlü `JWT_SECRET` ve veritabanı parolası üretir ve tüm servisleri başlatır.

Sonuç:
- Frontend: `http://localhost:3000`
- Backend Health: `http://localhost:3001/health`
- Seed servisi otomatik çalışır ve admin kullanıcıyı oluşturur (idempotent).

Kapatmak için:

```powershell
docker compose --env-file .env.docker down
```

## 3. Manuel Docker Çalıştırma

İsterseniz önce env dosyasını hazırlayın:

```bash
cp .env.docker.example .env.docker
```

Sonra başlatın:

```bash
docker compose --env-file .env.docker up -d --build
```

## 4. Admin Kullanıcı Bilgisi
- Admin kullanıcı adı/parolası `.env.docker` içindeki `SEED_ADMIN_USERNAME` ve `SEED_ADMIN_PASSWORD` ile belirlenir.
- Statik varsayılan `admin123` kullanılmaz.

Seed loglarını görmek için:

```bash
docker compose --env-file .env.docker logs seed
```

## 5. Güvenlik Notları
- Test webhook endpointi (`/api/webhook/test`) sadece token ile yetkili kullanıcıya açık ve `ALLOW_WEBHOOK_TEST=true` ise çalışır.
- `JWT_SECRET` en az 32 karakter değilse backend başlamaz.
- PostgreSQL ve Mongo host portları dışarı açılmamıştır; sadece Docker ağı içinde erişilir.

## 6. Meta WhatsApp Ayarları
Aşağıdaki değerleri `.env.docker` içinde güncelleyin:
- `WHATSAPP_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_BUSINESS_ACCOUNT_ID`

Webhook URL:
- `https://<domain>/api/webhook`

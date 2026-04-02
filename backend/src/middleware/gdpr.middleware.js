// KVKK/GDPR uyumlu veri işleme middleware'i
// Gelen telefon numaralarını loglarken maskeler

module.exports = function gdprMiddleware(req, res, next) {
  // Orijinal json fonksiyonunu yakala, hassas verileri maskele
  const originalJson = res.json.bind(res);
  res.json = function(data) {
    if (data && data.logs) {
      data.logs = data.logs.map(log => ({
        ...log,
        phone: maskPhone(log.phone || ''),
      }));
    }
    return originalJson(data);
  };
  next();
};

function maskPhone(phone) {
  if (!phone) return '***';
  return phone.replace(/(\+?\d{2,3})(\d{4,7})(\d{4})$/, '$1*****$3');
}

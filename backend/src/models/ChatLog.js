const mongoose = require('mongoose');

const chatLogSchema = new mongoose.Schema({
  phone:       { type: String, required: true, index: true },
  direction:   { type: String, enum: ['inbound', 'outbound'], required: true },
  message:     { type: String, required: true },
  messageType: { type: String, default: 'text' },
  wamid:       { type: String },       // WhatsApp message ID
  module:      { type: String },       // hangi modül yanıtladı
  masked:      { type: Boolean, default: false }, // KVKK maskeleme
  timestamp:   { type: Date, default: Date.now, index: true },
}, {
  collection: 'chat_logs',
  timestamps: false,
});

// KVKK: Telefon numarasını maskele (sadece son 4 hane göster)
chatLogSchema.statics.maskPhone = function(phone) {
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
};

const ChatLog = mongoose.model('ChatLog', chatLogSchema);
module.exports = ChatLog;

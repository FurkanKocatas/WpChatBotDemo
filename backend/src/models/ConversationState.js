const mongoose = require('mongoose');

// Conversation state — WhatsApp randevu akışı için durum makinesi
const conversationStateSchema = new mongoose.Schema({
  phone:   { type: String, required: true, unique: true, index: true },
  state:   {
    type: String,
    enum: ['idle', 'awaiting_name', 'awaiting_date', 'awaiting_time', 'confirming'],
    default: 'idle',
  },
  data: {
    name: String,
    date: String,
    time: String,
  },
  updatedAt: { type: Date, default: Date.now, expires: 3600 }, // 1 saat TTL
}, { collection: 'conversation_states' });

const ConversationState = mongoose.model('ConversationState', conversationStateSchema);
module.exports = ConversationState;

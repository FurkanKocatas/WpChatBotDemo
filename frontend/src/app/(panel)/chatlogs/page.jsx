'use client';
import { useEffect, useState } from 'react';
import { Search, Loader2, MessageCircle, Bot, User as UserIcon, Send, Phone } from 'lucide-react';
import { getConversations, getChatHistory, sendWebhookTestMessage } from '@/lib/api';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import toast from 'react-hot-toast';

export default function ChatlogsPage() {
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [phoneFilter, setPhoneFilter] = useState('');
  const [selectedPhone, setSelectedPhone] = useState('');
  const [testPhone, setTestPhone] = useState('');
  const [messageText, setMessageText] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });

  async function loadConversations(page = 1, phone = phoneFilter, preferredPhone = selectedPhone) {
    setLoadingConversations(true);
    try {
      const { data } = await getConversations({ page, limit: 20, phone });
      const list = data.conversations || [];
      setConversations(list);
      setPagination(data.pagination);

      if (list.length === 0) {
        setSelectedPhone('');
        setMessages([]);
        return;
      }

      const foundPreferred = preferredPhone && list.some((item) => item.phone === preferredPhone);
      const targetPhone = foundPreferred ? preferredPhone : list[0].phone;
      setSelectedPhone(targetPhone);
      setTestPhone((prev) => prev || targetPhone);
      await loadMessages(targetPhone);
    } catch {
      toast.error('Konuşmalar yüklenemedi.');
    } finally {
      setLoadingConversations(false);
    }
  }

  async function loadMessages(phone) {
    if (!phone) return;

    setLoadingMessages(true);
    try {
      const { data } = await getChatHistory(phone);
      setMessages(data || []);
    } catch {
      toast.error('Sohbet geçmişi yüklenemedi.');
    } finally {
      setLoadingMessages(false);
    }
  }

  useEffect(() => {
    loadConversations();
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    loadConversations(1, phoneFilter, '');
  }

  async function handleSendTestMessage(e) {
    e.preventDefault();

    const from = (testPhone || selectedPhone).replace(/\D/g, '');
    const text = messageText.trim();

    if (!from) {
      toast.error('Lütfen bir telefon numarası girin.');
      return;
    }
    if (!text) {
      toast.error('Lütfen mesaj yazın.');
      return;
    }

    setSending(true);
    try {
      await sendWebhookTestMessage({ from, text });
      setMessageText('');
      setSelectedPhone(from);
      setTestPhone(from);
      await loadConversations(1, phoneFilter, from);
      toast.success('Mesaj işlendi. Bot yanıtı sohbete eklendi.');
    } catch {
      toast.error('Test mesajı gönderilemedi.');
    } finally {
      setSending(false);
    }
  }

  function selectConversation(phone) {
    setSelectedPhone(phone);
    setTestPhone(phone);
    loadMessages(phone);
  }

  return (
    <div className="space-y-5">
      <div className="glass-card p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
        <form onSubmit={handleSearch} className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            className="input-field pl-9"
            placeholder="Telefon numarası (son 4 hane örn: 1234)"
            value={phoneFilter}
            onChange={(e) => setPhoneFilter(e.target.value)}
          />
        </form>
        <div className="text-sm text-text-muted">
          Toplam <b>{pagination.total}</b> konuşma gösteriliyor.
        </div>
      </div>

      <div className="glass-card overflow-hidden min-h-[65vh] grid grid-cols-1 lg:grid-cols-[320px_1fr]">
        <div className="border-r border-bg-border">
          {loadingConversations ? (
            <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-accent-purple" /></div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-text-muted text-sm gap-2">
              <MessageCircle className="w-10 h-10 opacity-30" />
              <p>Konuşma bulunamadı.</p>
            </div>
          ) : (
            <div className="max-h-[65vh] overflow-y-auto">
              {conversations.map((item) => {
                const active = item.phone === selectedPhone;
                return (
                  <button
                    key={item.phone}
                    onClick={() => selectConversation(item.phone)}
                    className={`w-full text-left p-4 border-b border-bg-border/60 transition ${active ? 'bg-bg-elevated' : 'hover:bg-bg-elevated/70'}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="font-mono text-sm text-text-primary flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-text-muted" />
                        {item.phone}
                      </div>
                      <div className="text-[11px] text-text-muted">
                        {item.lastTimestamp ? format(new Date(item.lastTimestamp), 'dd MMM HH:mm', { locale: tr }) : '-'}
                      </div>
                    </div>
                    <p className="text-xs text-text-muted line-clamp-2">{item.lastMessage}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col min-h-[65vh]">
          <div className="px-4 py-3 border-b border-bg-border flex items-center justify-between gap-3">
            <div>
              <div className="text-sm text-text-secondary">Aktif Konuşma</div>
              <div className="font-mono text-text-primary">{selectedPhone || '-'}</div>
            </div>
            <span className="badge-blue">{messages.length} mesaj</span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-bg-secondary/30">
            {!selectedPhone ? (
              <div className="h-full flex items-center justify-center text-text-muted text-sm">
                Sol taraftan konuşma seçin veya aşağıdan test numarası ile mesaj gönderin.
              </div>
            ) : loadingMessages ? (
              <div className="flex justify-center py-10"><Loader2 className="w-7 h-7 animate-spin text-accent-purple" /></div>
            ) : messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-text-muted text-sm">
                Bu numaraya ait mesaj bulunmuyor.
              </div>
            ) : (
              messages.map((msg, i) => {
                const inbound = msg.direction === 'inbound';
                return (
                  <div key={msg._id || i} className={`flex ${inbound ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 border ${inbound ? 'bg-bg-card border-bg-border text-text-primary' : 'bg-accent-purple/20 border-accent-purple/35 text-text-primary'}`}>
                      <div className="text-[11px] mb-1 text-text-muted flex items-center gap-1.5">
                        {inbound ? <UserIcon className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                        {inbound ? 'Müşteri' : 'Bot'}
                        <span>•</span>
                        <span>{format(new Date(msg.timestamp), 'dd MMM HH:mm', { locale: tr })}</span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendTestMessage} className="p-4 border-t border-bg-border grid grid-cols-1 lg:grid-cols-[220px_1fr_auto] gap-2">
            <input
              type="text"
              className="input-field font-mono"
              placeholder="Test numarası (örn: 90555...)"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
            />
            <input
              type="text"
              className="input-field"
              placeholder="Test mesajınızı yazın..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
            />
            <button type="submit" className="btn-primary justify-center" disabled={sending}>
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Gönder
            </button>
          </form>
        </div>
      </div>

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          <button
            disabled={pagination.page <= 1 || loadingConversations}
            onClick={() => loadConversations(pagination.page - 1, phoneFilter, selectedPhone)}
            className="btn-ghost"
          >
            Önceki
          </button>
          <span className="flex items-center px-4 text-sm text-text-secondary">
            Sayfa {pagination.page} / {pagination.pages}
          </span>
          <button
            disabled={pagination.page >= pagination.pages || loadingConversations}
            onClick={() => loadConversations(pagination.page + 1, phoneFilter, selectedPhone)}
            className="btn-ghost"
          >
            Sonraki
          </button>
        </div>
      )}
    </div>
  );
}

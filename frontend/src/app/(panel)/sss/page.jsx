'use client';
import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, X, Check, Loader2, Tag } from 'lucide-react';
import { getSSSList, createSSS, updateSSS, deleteSSS } from '@/lib/api';
import toast from 'react-hot-toast';

const EMPTY_FORM = { question: '', answer: '', keywords: '', priority: 0, is_active: true };

export default function SSSPage() {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [modal, setModal]     = useState(null); // null | 'new' | item
  const [form, setForm]       = useState(EMPTY_FORM);
  const [saving, setSaving]   = useState(false);
  const [deleting, setDeleting] = useState(null);

  async function load() {
    setLoading(true);
    try { const r = await getSSSList(); setItems(r.data); }
    catch { toast.error('SSS listesi yüklenemedi.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setForm(EMPTY_FORM);
    setModal('new');
  }

  function openEdit(item) {
    setForm({
      question: item.question,
      answer:   item.answer,
      keywords: item.keywords?.join(', ') || '',
      priority: item.priority ?? 0,
      is_active: item.is_active,
    });
    setModal(item);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      keywords: form.keywords.split(',').map(k => k.trim().toLowerCase()).filter(Boolean),
      priority: parseInt(form.priority) || 0,
    };
    try {
      if (modal === 'new') {
        await createSSS(payload);
        toast.success('SSS eklendi!');
      } else {
        await updateSSS(modal.id, payload);
        toast.success('SSS güncellendi!');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Hata oluştu.');
    } finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!confirm('Bu SSS kaydını silmek istediğinizden emin misiniz?')) return;
    setDeleting(id);
    try {
      await deleteSSS(id);
      toast.success('Silindi.');
      load();
    } catch { toast.error('Silinemedi.'); }
    finally { setDeleting(null); }
  }

  const filtered = items.filter(i =>
    i.question.toLowerCase().includes(search.toLowerCase()) ||
    i.keywords?.some(k => k.includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-5">
      {/* Araç çubuğu */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            className="input-field pl-9 text-sm"
            placeholder="Soru veya anahtar kelime ara..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button id="sss-add-btn" onClick={openNew} className="btn-primary whitespace-nowrap">
          <Plus className="w-4 h-4" /> Yeni SSS Ekle
        </button>
      </div>

      {/* Tablo */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-accent-purple" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-text-muted text-sm">
              {search ? 'Aramanızla eşleşen kayıt bulunamadı.' : 'Henüz SSS eklenmemiş.'}
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Soru</th>
                  <th>Anahtar Kelimeler</th>
                  <th>Öncelik</th>
                  <th>Durum</th>
                  <th className="text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id} className="group">
                    <td className="text-text-muted w-10">{item.id}</td>
                    <td>
                      <p className="font-medium text-text-primary">{item.question}</p>
                      <p className="text-text-muted text-xs mt-0.5 line-clamp-1">{item.answer}</p>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {item.keywords?.slice(0, 4).map(kw => (
                          <span key={kw} className="badge-purple text-[10px] flex items-center gap-1">
                            <Tag className="w-2.5 h-2.5" />{kw}
                          </span>
                        ))}
                        {item.keywords?.length > 4 && (
                          <span className="text-xs text-text-muted">+{item.keywords.length - 4}</span>
                        )}
                      </div>
                    </td>
                    <td className="text-text-secondary">{item.priority}</td>
                    <td>
                      {item.is_active
                        ? <span className="badge-green">Aktif</span>
                        : <span className="badge-red">Pasif</span>}
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-accent-purple hover:bg-accent-purple/10 transition-colors">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(item.id)} disabled={deleting === item.id}
                          className="p-1.5 rounded-lg text-text-muted hover:text-status-danger hover:bg-status-danger/10 transition-colors">
                          {deleting === item.id
                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            : <Trash2 className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-card w-full max-w-lg p-6 shadow-2xl animate-slide-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-text-primary text-base">
                {modal === 'new' ? 'Yeni SSS Ekle' : 'SSS Düzenle'}
              </h3>
              <button onClick={() => setModal(null)} className="text-text-muted hover:text-text-primary transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="label">Soru</label>
                <input className="input-field" value={form.question}
                  onChange={e => setForm({ ...form, question: e.target.value })}
                  placeholder="Çalışma saatleriniz nedir?" required />
              </div>
              <div>
                <label className="label">Cevap</label>
                <textarea className="textarea-field" rows={4} value={form.answer}
                  onChange={e => setForm({ ...form, answer: e.target.value })}
                  placeholder="Pazartesi - Cuma 09:00 - 18:00..." required />
              </div>
              <div>
                <label className="label">Anahtar Kelimeler <span className="normal-case font-normal">(virgülle ayırın)</span></label>
                <input className="input-field" value={form.keywords}
                  onChange={e => setForm({ ...form, keywords: e.target.value })}
                  placeholder="saat, çalışma, ne zaman, açık" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Öncelik</label>
                  <input type="number" className="input-field" value={form.priority}
                    onChange={e => setForm({ ...form, priority: e.target.value })} min={0} max={100} />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <div className={`relative w-10 h-5 rounded-full transition-colors ${form.is_active ? 'bg-accent-purple' : 'bg-bg-border'}`}
                         onClick={() => setForm({ ...form, is_active: !form.is_active })}>
                      <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.is_active ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </div>
                    <span className="text-sm text-text-secondary">{form.is_active ? 'Aktif' : 'Pasif'}</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setModal(null)} className="btn-ghost flex-1 justify-center">İptal</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {saving ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

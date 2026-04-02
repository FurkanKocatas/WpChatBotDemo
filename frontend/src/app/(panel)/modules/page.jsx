'use client';
import { useEffect, useState } from 'react';
import { ToggleLeft, Loader2, Bot, CalendarDays, MessageSquare } from 'lucide-react';
import { getModules, updateModule } from '@/lib/api';
import toast from 'react-hot-toast';

const MODULE_INFO = {
  'sss': { icon: MessageSquare, desc: 'Kullanıcılardan gelen soruları predefined anahtar kelimelere göre cevaplar.' },
  'appointment': { icon: CalendarDays, desc: 'Otomatik randevu sürecini yönetir. Kullanıcılardan ad, tarih ve saat bilgisi alır.' },
  'ai': { icon: Bot, desc: 'Yapay zeka (LLM) entegrasyonu. Diğer modüller yanıt bulamadığında serbest metin cevap üretir.' }
};

export default function ModulesPage() {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(null);

  async function load() {
    try {
      const { data } = await getModules();
      setModules(data);
    } catch { toast.error('Modüller alınamadı.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleToggle(mod) {
    setToggling(mod.name);
    try {
      const updated = await updateModule(mod.name, { is_enabled: !mod.is_enabled });
      setModules(prev => prev.map(m => m.name === updated.data.name ? updated.data : m));
      toast.success(`${mod.display_name} ${!mod.is_enabled ? 'aktif' : 'pasif'} edildi.`);
    } catch {
      toast.error('Guncellenemedi.');
    } finally {
      setToggling(null);
    }
  }

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-accent-purple" /></div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
       {modules.map(mod => {
         const info = MODULE_INFO[mod.name] || {};
         const Icon = info.icon || ToggleLeft;
         const isActive = mod.is_enabled;

         return (
           <div key={mod.name} className={`glass-card p-6 relative overflow-hidden transition-all ${isActive ? 'border-accent-purple/50 shadow-lg shadow-purple-900/10' : 'opacity-80'}`}>
              <div className="flex justify-between items-start mb-4">
                 <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isActive ? 'bg-accent-purple text-white' : 'bg-bg-elevated text-text-muted'}`}>
                    <Icon className="w-6 h-6" />
                 </div>
                 {toggling === mod.name ? (
                     <Loader2 className="w-6 h-6 animate-spin text-text-muted" />
                 ) : (
                     <button
                       onClick={() => handleToggle(mod)}
                       className={`relative w-12 h-6 rounded-full transition-colors ${isActive ? 'bg-accent-purple' : 'bg-bg-border'}`}
                     >
                       <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${isActive ? 'translate-x-7' : 'translate-x-1'}`} />
                     </button>
                 )}
              </div>
              <h3 className="text-lg font-semibold text-text-primary">{mod.display_name}</h3>
              <p className="text-sm text-text-muted mt-2 leading-relaxed">
                 {info.desc || 'Bu modül uygulamanın belirli fonksiyonlarını yönetir.'}
              </p>
              {mod.name === 'ai' && isActive && (
                 <div className="mt-4 p-3 bg-status-warning/10 border border-status-warning/30 rounded-lg text-xs text-status-warning">
                    ⚠️ AI modülünü aktifleştirdiğiniz için backend'de gercek OpenAI çağrılarının uncomment edilmesi ve API anahtarının girilmesi gerekmektedir.
                 </div>
              )}
           </div>
         );
       })}
    </div>
  );
}

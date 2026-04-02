'use client';
import { useEffect, useState } from 'react';
import { CalendarDays, Clock, Phone, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { getAppointments, updateAppointment, cancelAppointment } from '@/lib/api';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import toast from 'react-hot-toast';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [filter, setFilter]             = useState('all'); // all, beklemede, onaylandi, tamamlandi
  const [updating, setUpdating]         = useState(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await getAppointments();
      setAppointments(data);
    } catch {
      toast.error('Randevular yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleStatusChange(id, newStatus) {
    setUpdating(id);
    try {
      if (newStatus === 'iptal') {
        if (!confirm('Randevuyu iptal etmek istediğinize emin misiniz?')) return;
        await cancelAppointment(id);
      } else {
        await updateAppointment(id, { status: newStatus });
      }
      toast.success('Durum güncellendi.');
      load();
    } catch {
      toast.error('Durum güncellenemedi.');
    } finally {
      setUpdating(null);
    }
  }

  const filtered = appointments.filter(a => filter === 'all' || a.status === filter);

  return (
    <div className="space-y-5">
      {/* Filtreler */}
      <div className="flex gap-2 p-1 bg-bg-secondary rounded-lg w-max">
        {['all', 'beklemede', 'onaylandi', 'tamamlandi'].map(f => (
          <button key={f}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${filter === f ? 'bg-bg-elevated text-text-primary shadow' : 'text-text-muted hover:text-text-secondary'}`}
            onClick={() => setFilter(f)}>
            {f === 'all' ? 'Tümü' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Liste */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-accent-purple" /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-text-muted text-sm gap-2">
            <CalendarDays className="w-12 h-12 opacity-30" />
            <p>Bu kategoride randevu bulunmuyor.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Müşteri</th>
                <th>İletişim</th>
                <th>Tarih & Saat</th>
                <th>Durum</th>
                <th className="text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(app => (
                <tr key={app.id}>
                  <td className="font-medium">{app.customer_name || 'İsimsiz'}</td>
                  <td>
                    <div className="flex items-center gap-2 text-text-secondary">
                      <Phone className="w-3.5 h-3.5" /> {app.customer_phone}
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <span className="flex items-center gap-1.5 font-medium">
                        <CalendarDays className="w-3.5 h-3.5 text-accent-purple" />
                        {format(new Date(String(app.appointment_date).substring(0, 10) + 'T12:00:00'), 'dd MMM yyyy', { locale: tr })}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-text-muted">
                        <Clock className="w-3.5 h-3.5" />
                        {String(app.appointment_time).slice(0, 5)}
                      </span>
                    </div>
                  </td>
                  <td>
                    {app.status === 'beklemede' && <span className="badge-yellow">Beklemede</span>}
                    {app.status === 'onaylandi' && <span className="badge-green">Onaylandı</span>}
                    {app.status === 'tamamlandi' && <span className="badge-blue">Tamamlandı</span>}
                    {app.status === 'iptal' && <span className="badge-red">İptal Edildi</span>}
                  </td>
                  <td className="text-right">
                     {app.status === 'beklemede' && (
                       <div className="flex justify-end gap-2">
                         <button onClick={() => handleStatusChange(app.id, 'onaylandi')} disabled={updating === app.id} className="btn-success py-1.5 px-3">
                           <CheckCircle2 className="w-4 h-4" /> Onayla
                         </button>
                         <button onClick={() => handleStatusChange(app.id, 'iptal')} disabled={updating === app.id} className="btn-danger py-1.5 px-3">
                           <XCircle className="w-4 h-4" /> İptal
                         </button>
                       </div>
                     )}
                     {app.status === 'onaylandi' && (
                        <button onClick={() => handleStatusChange(app.id, 'tamamlandi')} disabled={updating === app.id} className="btn-primary py-1.5 px-3">
                           Tamamlandı
                        </button>
                     )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

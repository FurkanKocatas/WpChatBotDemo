'use client';
import { useEffect, useState } from 'react';
import {
  MessageSquare, CalendarDays, TrendingUp, Users,
  ArrowUpRight, ArrowDownRight, RefreshCw, Clock
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import { getAnalyticsSummary, getAppointments } from '@/lib/api';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

function StatCard({ icon: Icon, label, value, sub, color, glow, trend }) {
  return (
    <div className={`glass-card p-5 flex flex-col gap-3 ${glow} hover:scale-[1.01] transition-transform duration-200`}>
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        {trend !== undefined && (
          <span className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? 'text-status-success' : 'text-status-danger'}`}>
            {trend >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-text-primary">{value ?? '—'}</p>
        <p className="text-sm text-text-secondary mt-0.5">{label}</p>
        {sub && <p className="text-xs text-text-muted mt-1">{sub}</p>}
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (active && payload?.length) {
    return (
      <div className="glass-card px-3 py-2 text-xs">
        <p className="text-text-secondary mb-1">{label}</p>
        <p className="text-accent-purple font-semibold">{payload[0].value} mesaj</p>
      </div>
    );
  }
  return null;
}

export default function DashboardPage() {
  const [stats, setStats]           = useState(null);
  const [recentAppts, setRecentAppts] = useState([]);
  const [loading, setLoading]       = useState(true);

  async function fetchData() {
    setLoading(true);
    try {
      const [s, a] = await Promise.all([
        getAnalyticsSummary(),
        getAppointments({ status: 'beklemede' }),
      ]);
      setStats(s.data);
      setRecentAppts(a.data.slice(0, 5));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchData(); }, []);

  const chartData = stats?.weeklyMessages?.map(d => ({
    gun: format(new Date(d.date), 'dd MMM', { locale: tr }),
    mesaj: d.count,
  })) || [];

  const STATUS_MAP = {
    beklemede:  { label: 'Beklemede',  cls: 'badge-yellow' },
    onaylandi:  { label: 'Onaylandı',  cls: 'badge-green' },
    iptal:      { label: 'İptal',      cls: 'badge-red' },
    tamamlandi: { label: 'Tamamlandı', cls: 'badge-blue' },
  };

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Genel Bakış</h2>
          <p className="text-sm text-text-muted">Son güncelleme: {new Date().toLocaleTimeString('tr-TR')}</p>
        </div>
        <button onClick={fetchData}
          className="btn-ghost text-xs gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Yenile
        </button>
      </div>

      {/* Stat Kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={MessageSquare}  label="Toplam Mesaj"     value={stats?.totalMessages}      sub={`Bugün: ${stats?.todayMessages ?? 0}`}       color="bg-accent-purple"    glow="stat-glow-purple" trend={12} />
        <StatCard icon={CalendarDays}   label="Toplam Randevu"   value={stats?.totalAppointments}  sub={`Bekleyen: ${stats?.pendingAppointments ?? 0}`} color="bg-accent-green"   glow="stat-glow-green"  trend={5}  />
        <StatCard icon={TrendingUp}     label="Gelen Mesaj"      value={stats?.totalInbound}       sub="WhatsApp üzerinden"                           color="bg-status-info"      glow="stat-glow-blue"   trend={8}  />
        <StatCard icon={Users}          label="Bugünkü Randevu"  value={stats?.todayAppointments}  sub={`Gönderilen: ${stats?.totalOutbound ?? 0}`}   color="bg-status-warning"   glow="stat-glow-orange" />
      </div>

      {/* Grafik + Son Randevular */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Haftalık Mesaj Grafiği */}
        <div className="lg:col-span-2 glass-card p-5">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-text-primary">Son 7 Gün — Mesaj Trafiği</h3>
            <span className="badge-purple">Haftalık</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="purpleGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2f50" vertical={false} />
              <XAxis dataKey="gun" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="mesaj" stroke="#7c3aed" strokeWidth={2}
                    fill="url(#purpleGrad)" dot={{ fill: '#7c3aed', strokeWidth: 0, r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Son Bekleyen Randevular */}
        <div className="glass-card p-5 flex flex-col">
          <h3 className="font-semibold text-text-primary mb-4">Bekleyen Randevular</h3>
          {recentAppts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-text-muted text-sm gap-2">
              <CalendarDays className="w-10 h-10 opacity-30" />
              <p>Bekleyen randevu yok</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {recentAppts.map(a => (
                <li key={a.id} className="flex items-center gap-3 p-3 rounded-lg bg-bg-elevated">
                  <div className="w-8 h-8 rounded-lg bg-accent-green/15 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-accent-green" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {a.customer_name || a.customer_phone}
                    </p>
                    <p className="text-xs text-text-muted">
                      {format(new Date(a.appointment_date + 'T00:00:00'), 'dd MMM', { locale: tr })} · {String(a.appointment_time).slice(0,5)}
                    </p>
                  </div>
                  <span className={`${STATUS_MAP[a.status]?.cls || 'badge-blue'} ml-auto whitespace-nowrap`}>
                    {STATUS_MAP[a.status]?.label || a.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

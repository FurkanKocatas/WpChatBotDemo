'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard, MessageSquare, CalendarDays,
  MessagesSquare, ToggleLeft, LogOut, X, Zap
} from 'lucide-react';
import { clearAuth, getUser } from '@/lib/auth';

const NAV_ITEMS = [
  { href: '/dashboard',    icon: LayoutDashboard,  label: 'Kontrol Paneli' },
  { href: '/sss',          icon: MessageSquare,     label: 'SSS Yönetimi' },
  { href: '/appointments', icon: CalendarDays,      label: 'Randevular' },
  { href: '/chatlogs',     icon: MessagesSquare,    label: 'Sohbet Kayıtları' },
  { href: '/modules',      icon: ToggleLeft,        label: 'Modüller' },
];

export default function Sidebar({ open, onClose, pathname }) {
  const router = useRouter();
  const user = getUser();

  function handleLogout() {
    clearAuth();
    router.push('/login');
  }

  return (
    <aside className={`
      fixed top-0 left-0 h-full w-64 z-30 flex flex-col
      border-r border-bg-border
      transition-transform duration-300 ease-in-out
      lg:translate-x-0
      ${open ? 'translate-x-0' : '-translate-x-full'}
    `} style={{ background: 'linear-gradient(180deg, #0d1528 0%, #0a0f1e 100%)' }}>

      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-bg-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
               style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }}>
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-text-primary text-sm">WPChatbot</span>
            <p className="text-[10px] text-text-muted">Yönetim Paneli</p>
          </div>
        </div>
        <button onClick={onClose} className="lg:hidden text-text-muted hover:text-text-primary">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-text-muted mb-3">
          Menü
        </p>
        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname?.startsWith(href));
          return (
            <Link key={href} href={href} onClick={onClose}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                transition-all duration-200 group
                ${active
                  ? 'bg-accent-purple/20 text-text-primary border border-accent-purple/30'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated'}
              `}>
              <Icon className={`w-4.5 h-4.5 flex-shrink-0 transition-colors
                ${active ? 'text-accent-purple' : 'text-text-muted group-hover:text-accent-purple'}`}
                style={{ width: 18, height: 18 }} />
              {label}
              {active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-accent-purple" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* AI Modülü Durumu */}
      <div className="mx-3 mb-3 px-3 py-2.5 rounded-lg border border-status-warning/20 bg-status-warning/5">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-status-warning" />
          <span className="text-xs text-status-warning font-medium">AI Modülü Devre Dışı</span>
        </div>
        <p className="text-[10px] text-text-muted mt-0.5">Kural tabanlı mod aktif</p>
      </div>

      {/* User & Logout */}
      <div className="px-3 py-4 border-t border-bg-border">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg mb-2 bg-bg-elevated">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
               style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)' }}>
            {user?.username?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-text-primary truncate">{user?.username || 'admin'}</p>
            <p className="text-[10px] text-text-muted">Yönetici</p>
          </div>
        </div>
        <button onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-text-secondary
                     hover:text-status-danger hover:bg-status-danger/10 transition-all duration-200">
          <LogOut className="w-4 h-4" />
          Çıkış Yap
        </button>
      </div>
    </aside>
  );
}

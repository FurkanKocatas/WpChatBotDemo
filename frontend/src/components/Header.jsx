'use client';
import { Menu, Bell, RefreshCw } from 'lucide-react';
import { usePathname } from 'next/navigation';

const PAGE_TITLES = {
  '/dashboard':    { title: 'Kontrol Paneli',    subtitle: 'Genel istatistikler ve özet bilgiler' },
  '/sss':          { title: 'SSS Yönetimi',       subtitle: 'Sıkça sorulan sorular ve cevaplar' },
  '/appointments': { title: 'Randevular',          subtitle: 'Randevu takvimi ve yönetimi' },
  '/chatlogs':     { title: 'Sohbet Kayıtları',   subtitle: 'WhatsApp mesaj geçmişi' },
  '/modules':      { title: 'Modül Yönetimi',     subtitle: 'Chatbot modüllerini açın veya kapatın' },
};

export default function Header({ onMenuClick }) {
  const pathname = usePathname();
  const info = PAGE_TITLES[pathname] || { title: 'Yönetim Paneli', subtitle: '' };

  const now = new Date().toLocaleDateString('tr-TR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-bg-border"
            style={{ background: 'rgba(10, 15, 30, 0.85)', backdropFilter: 'blur(12px)' }}>
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors">
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-base font-semibold text-text-primary">{info.title}</h1>
          <p className="text-xs text-text-muted hidden sm:block">{info.subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-text-muted hidden md:block">{now}</span>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-accent-green/30 bg-accent-green/10">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse-slow" />
          <span className="text-xs text-accent-green font-medium">WhatsApp Aktif</span>
        </div>
      </div>
    </header>
  );
}

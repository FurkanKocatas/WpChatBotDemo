'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare, Lock, User, Eye, EyeOff, Loader2 } from 'lucide-react';
import { login } from '@/lib/api';
import { setAuth } from '@/lib/auth';
import toast, { Toaster } from 'react-hot-toast';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm]         = useState({ username: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login(form);
      setAuth(res.data.token, res.data.user);
      toast.success('Giriş başarılı!');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Giriş başarısız. Bilgileri kontrol edin.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
         style={{ background: 'linear-gradient(135deg, #0a0f1e 0%, #0f1629 50%, #130f2a 100%)' }}>
      <Toaster position="top-center" toastOptions={{
        style: { background: '#131d35', color: '#f0f4ff', border: '1px solid #1e2f50' }
      }} />

      {/* Arka plan efektleri */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-10"
             style={{ background: 'radial-gradient(circle, #7c3aed, transparent)' }} />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full opacity-10"
             style={{ background: 'radial-gradient(circle, #25d366, transparent)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-5"
             style={{ background: 'radial-gradient(circle, #3b82f6, transparent)' }} />
      </div>

      {/* Login Kutusu */}
      <div className="relative w-full max-w-md mx-4 animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
               style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }}>
            <MessageSquare className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">WPChatbot</h1>
          <p className="text-text-secondary text-sm mt-1">Yönetim Paneli</p>
        </div>

        {/* Form Kutusu */}
        <div className="glass-card p-8"
             style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.4), 0 0 60px rgba(124,58,237,0.08)' }}>
          <h2 className="text-lg font-semibold text-text-primary mb-6">Yönetici Girişi</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Kullanıcı adı */}
            <div>
              <label className="label">Kullanıcı Adı</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  id="username"
                  type="text"
                  placeholder="admin"
                  value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  className="input-field pl-10"
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Şifre */}
            <div>
              <label className="label">Şifre</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className="input-field pl-10 pr-10"
                  required
                  autoComplete="current-password"
                />
                <button type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button id="login-btn" type="submit" disabled={loading}
              className="btn-primary w-full justify-center py-3 text-base mt-2"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)' }}>
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Giriş yapılıyor...</>
                : 'Giriş Yap'}
            </button>
          </form>

          <p className="text-center text-xs text-text-muted mt-6">
            Varsayılan: admin / admin123 — lütfen giriş sonrası şifrenizi değiştirin
          </p>
        </div>

        <p className="text-center text-xs text-text-muted mt-4">
          © 2024 WPChatbot · KVKK Uyumlu
        </p>
      </div>
    </div>
  );
}

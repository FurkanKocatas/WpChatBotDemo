import axios from 'axios';

const SERVER_API_BASE = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: typeof window === 'undefined' ? `${SERVER_API_BASE}/api` : '/api',
  timeout: 10000,
});

// Token'ı her isteğe ekle
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401 → login sayfasına yönlendir
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ─────────────────────────────────────────────────────
export const login = (data) => api.post('/auth/login', data);
export const getMe  = ()     => api.get('/auth/me');
export const changePassword = (data) => api.post('/auth/change-password', data);

// ── SSS ──────────────────────────────────────────────────────
export const getSSSList    = ()       => api.get('/sss');
export const createSSS     = (data)   => api.post('/sss', data);
export const updateSSS     = (id, d)  => api.put(`/sss/${id}`, d);
export const deleteSSS     = (id)     => api.delete(`/sss/${id}`);

// ── Randevular ────────────────────────────────────────────────
export const getAppointments    = (params) => api.get('/appointments', { params });
export const createAppointment  = (data)   => api.post('/appointments', data);
export const updateAppointment  = (id, d)  => api.put(`/appointments/${id}`, d);
export const cancelAppointment  = (id)     => api.delete(`/appointments/${id}`);
export const getAvailableDates  = ()       => api.get('/appointments/available-dates');
export const getAvailableSlots  = (date)   => api.get('/appointments/available-slots', { params: { date } });

// ── Sohbet Kayıtları ──────────────────────────────────────────
export const getChatLogs        = (params) => api.get('/chatlogs', { params });
export const getConversations   = (params) => api.get('/chatlogs/conversations', { params });
export const getChatHistory     = (phone)  => api.get(`/chatlogs/phone/${phone}`);
export const sendWebhookTestMessage = (data) => api.post('/webhook/test', data);

// ── Analitik ──────────────────────────────────────────────────
export const getAnalyticsSummary     = () => api.get('/analytics/summary');
export const getAppointmentsByDate   = () => api.get('/analytics/appointments-by-date');

// ── Modüller ──────────────────────────────────────────────────
export const getModules      = ()          => api.get('/modules');
export const updateModule    = (name, d)   => api.put(`/modules/${name}`, d);

export default api;

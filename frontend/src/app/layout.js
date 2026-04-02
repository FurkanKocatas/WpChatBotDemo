import './globals.css';

export const metadata = {
  title: 'WPChatbot Yönetim Paneli',
  description: 'WhatsApp Chatbot Yönetim ve Analitik Paneli',
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}

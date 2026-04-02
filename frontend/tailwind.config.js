/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary:   '#0a0f1e',
          secondary: '#0f1629',
          card:      '#131d35',
          elevated:  '#1a2642',
          border:    '#1e2f50',
        },
        accent: {
          purple:    '#7c3aed',
          purpleHov: '#6d28d9',
          blue:      '#3b82f6',
          green:     '#25d366',
          greenHov:  '#1ebe57',
        },
        text: {
          primary:   '#f0f4ff',
          secondary: '#94a3b8',
          muted:     '#4a5568',
        },
        status: {
          success: '#10b981',
          warning: '#f59e0b',
          danger:  '#ef4444',
          info:    '#3b82f6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':    'fadeIn 0.3s ease-out',
        'slide-in':   'slideIn 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideIn: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
};

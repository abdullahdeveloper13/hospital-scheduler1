/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#2563EB',
        secondary: '#14B8A6',
        accent: '#F59E0B',
        bgLight: '#F8FAFC',
        bgDark: '#0F172A',
        textPrimary: '#0F172A',
        textSecondary: '#64748B',
      },
      borderRadius: {
        card: '20px',
      },
    },
  },
  plugins: [],
};

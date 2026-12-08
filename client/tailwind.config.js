/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'] },
      colors: { ink: { 950: '#07080d', 900: '#0b0d14', 800: '#11141d', 700: '#181c28', 600: '#232838' } },
      boxShadow: { glow: '0 0 60px -12px rgba(99,102,241,.45)' },
    },
  },
  plugins: [],
};

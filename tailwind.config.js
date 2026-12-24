/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'Segoe UI',
          '-apple-system',
          'BlinkMacSystemFont',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        slate: {
          50: '#f8f7ed', 100: '#f1f1e5', 200: '#e1e6d6', 300: '#c6cfbc',
          400: '#a5b29e', 500: '#869781', 600: '#61745e', 700: '#435643',
          800: '#324335', 900: '#26352a', 950: '#18231c',
        },
        canvas: {
          DEFAULT: '#172019',
          soft: '#1e2a21',
          elevated: '#29382d',
        },
        accent: {
          pear: '#cedd81',
          'pear-soft': '#e4edab',
          moss: '#8fb697',
          'moss-soft': '#b8d6b4',
        },
      },
      boxShadow: {
        calm: '0 20px 60px -20px rgba(8, 12, 24, 0.7)',
        orb: '0 12px 32px rgba(11, 21, 15, 0.20)',
      },
    },
  },
  plugins: [],
};

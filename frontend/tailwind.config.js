/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f5f7fa',
          100: '#e9eef5',
          200: '#cfdae8',
          300: '#a8bdd4',
          400: '#7899bb',
          500: '#577ba0',
          600: '#446184',
          700: '#384f6c',
          800: '#30425a',
          900: '#1c2c3f',
          950: '#101b2b',
        },
        brand: {
          50: '#ecfdf7',
          100: '#d1fae9',
          200: '#a7f3d5',
          300: '#6ee7bb',
          400: '#34d39e',
          500: '#10b883',
          600: '#05966b',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 27, 43, 0.04), 0 8px 24px -12px rgba(16, 27, 43, 0.12)',
      },
    },
  },
  plugins: [],
};

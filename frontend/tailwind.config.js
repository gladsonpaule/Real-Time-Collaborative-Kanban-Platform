/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: '#F5F6FA',
        ink: '#1B1D28',
        surface: '#FFFFFF',
        line: '#E4E6EF',
        brand: {
          DEFAULT: '#5B5FEF',
          dark: '#4145C7',
          light: '#EEEEFE',
        },
        amber: {
          DEFAULT: '#F5A623',
          light: '#FEF3E0',
        },
        live: '#2FBF71',
      },
      boxShadow: {
        card: '0 1px 2px rgba(27,29,40,0.06), 0 1px 1px rgba(27,29,40,0.04)',
        'card-hover': '0 6px 16px rgba(27,29,40,0.12)',
        column: '0 1px 3px rgba(27,29,40,0.05)',
      },
      borderRadius: {
        card: '10px',
        column: '14px',
      },
    },
  },
  plugins: [],
};

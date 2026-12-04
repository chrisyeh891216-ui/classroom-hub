/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F5F2EB',
        ivory: '#FDFBF7',
        line: '#E5DFD3',
        earth: '#8C7355',
        soft: '#EBE6DC',
        ink: '#3E3A35',
        water: '#A9C4C2',
        deep: '#6F9592',
      },
      fontFamily: { serif: ['"Noto Serif TC"', 'serif'] },
    },
  },
  plugins: [],
};

import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FFFDFD',
        'ivory-secondary': '#FAF4F4',
        crimson: '#B8001F',
        'crimson-dark': '#8F0018',
        burgundy: '#B8001F',
        'burgundy-dark': '#8F0018',
        gold: '#D4AF37',
        'gold-dark': '#B59122',
        ink: '#240A0E',
        surface: '#FFFFFF',
        muted: '#6B4C51',
        hairline: '#F0E2E4',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;

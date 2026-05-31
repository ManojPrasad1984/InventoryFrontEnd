// tailwind.config.ts — Pepsi brand tokens + global utilities
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'pepsi-blue':  '#004B93',
        'pepsi-red':   '#E3001B',
        'pepsi-light': '#E8F0F9',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;

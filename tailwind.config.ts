import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          canvas: '#FAF8F5',
          surface: '#F5EFE6',
          blush: '#EAD9D2',
          brown: '#2A1E17',
          'brown-hover': '#3D2C22',
          gold: '#C8A96A',
          'gold-accessible': '#8F7139',
          taupe: '#6B5B51',
          border: '#E4DDD4',
          success: '#3F6A4E',
          warning: '#9E6A26',
          error: '#A6443D',
        },
      },
      fontFamily: {
        'ar-sans': ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        'ar-serif': ['"Amiri"', 'serif'],
        'en-sans': ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        'en-serif': ['"Cormorant Garamond"', 'serif'],
      },
      boxShadow: {
        subtle: '0 8px 24px rgba(42, 30, 23, 0.06)',
        editorial: '0 20px 50px rgba(42, 30, 23, 0.08)',
      },
      transitionTimingFunction: {
        luxury: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

export default config;

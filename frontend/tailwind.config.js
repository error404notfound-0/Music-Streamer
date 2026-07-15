/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Brand palette from the design spec
        brand: {
          DEFAULT: '#1DB954',
          accent: '#1ED760',
          dark: '#169C46',
        },
        base: '#121212',   // page background
        card: '#181818',   // card surface
        elevated: '#242424',
        muted: '#b3b3b3',
        subtle: '#7a7a7a',
      },
      fontFamily: {
        sans: ['Poppins', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'gradient-drift': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(3%, -4%) scale(1.08)' },
          '66%': { transform: 'translate(-3%, 3%) scale(0.95)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        // Audio bars in the "now playing" indicator
        eq: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'spin-slow': {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'gradient-drift': 'gradient-drift 18s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
        eq: 'eq 0.9s ease-in-out infinite',
        'spin-slow': 'spin-slow 18s linear infinite',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};

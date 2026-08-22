/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#05080d',
          900: '#080d14',
          850: '#0b131c',
          800: '#0f1922',
          700: '#152230',
          600: '#1e2f40',
          500: '#33495d',
        },
        storm: {
          950: '#040a12',
          900: '#071726',
          800: '#0a2033',
          700: '#0e2c45',
          600: '#134066',
          500: '#1a5688',
          glow: '#3fa9dd',
        },
        cyan: {
          glow: '#5eead4',
        },
        signal: {
          amber: '#f0a84e',
          red: '#e2543f',
          green: '#4ade9c',
        },
        alert: {
          DEFAULT: '#ff3b3b',
          bright: '#ff5c5c',
          deep: '#9c1c1c',
          amber: '#ffb020',
        },
      },
      fontFamily: {
        display: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(94, 234, 212, 0.35)',
        panel: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 32px -8px rgba(0,0,0,0.6)',
        alert: '0 0 0 1px rgba(255,59,59,0.5), 0 0 32px -4px rgba(255,59,59,0.55)',
      },
      backgroundImage: {
        grid: 'linear-gradient(rgba(94,234,212,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(94,234,212,0.05) 1px, transparent 1px)',
        'hazard-stripes':
          'repeating-linear-gradient(135deg, rgba(255,176,32,0.9) 0px, rgba(255,176,32,0.9) 10px, rgba(20,14,4,0.9) 10px, rgba(20,14,4,0.9) 20px)',
        'storm-sky': 'radial-gradient(120% 90% at 50% -10%, rgba(26,86,136,0.35), rgba(4,10,18,0) 60%)',
      },
    },
  },
  plugins: [],
};

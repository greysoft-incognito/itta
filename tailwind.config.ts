import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{vue,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          1: '#0D1B2A',
          2: '#1B2D45',
          3: '#2E4057',
          4: '#4A6FA5',
          5: '#6B8FBF',
        },
        gold: {
          DEFAULT: '#C9A84C',
          light: '#F5EDD4',
          dark: '#8A7233',
        },
        teal: {
          DEFAULT: '#1D9E75',
          light: '#E1F5EE',
        },
        coral: {
          DEFAULT: '#E85D4A',
          light: '#FFF0EE',
        },
        // Content-surface white. Used by the immediate page container so
        // content sits on a clean white card over the grey `paper` body bg.
        cream: '#FFFFFF',
        // Body / root backdrop — soft grey leaning white. Frames the white
        // page container and shows through during iOS overscroll.
        paper: '#F5F5F7',
        warm: '#F4F1EA',
        ink: {
          1: '#0A0F1A',
          2: '#3A4A5C',
          3: '#7A8A9C',
        },
        line: '#E0DDD5',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
        btn: '16px',
        chip: '999px',
        sheet: '24px',
      },
      boxShadow: {
        card: '0 8px 32px rgba(13,27,42,0.10)',
        lift: '0 16px 48px rgba(13,27,42,0.18)',
        nav: '0 -4px 24px rgba(13,27,42,0.06)',
      },
      screens: {
        xs: '375px',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.5', transform: 'scale(1.3)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.38s ease both',
        'pulse-dot': 'pulseDot 2s infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;

/** @type {import('tailwindcss').Config} */
// Design tokens ported 1:1 from the main itta app's tailor-side "Atelier
// Console" system (the `tui` namespace in ../../tailwind.config.ts). The
// conference site reuses the SAME indigo/slate palette so it reads as the
// same brand at the event.
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        // Accent = itta dark gold (the client-brand gold, not the tailor
        // indigo). DEFAULT is the interactive primary; the tints are for
        // soft backgrounds and on-navy accents.
        accent: {
          DEFAULT: '#8A7233', // dark gold, interaction / primary
          deep: '#6E5B28', // hover / pressed
          50: '#F7F1DE',
          100: '#EFE3BC',
          300: '#D9C079',
        },
        // itta client-brand pairing: navy backgrounds under gold accents.
        navy: {
          DEFAULT: '#0D1B2A',
          1: '#0D1B2A',
          2: '#1B2D45',
          3: '#2E4057',
        },
        gold: {
          DEFAULT: '#C9A84C', // bright gold, highlights / on-navy accents
          light: '#F5EDD4',
          dark: '#8A7233',
        },
        slate: { brand: '#64748B' }, // secondary / outlined
        surface: '#F8FAFC', // card & section backgrounds
        line: '#E2E8F0', // dividers & borders
        ink: '#0F172A', // titles & headings
        body: '#475569', // body text & subtitles
        mute: '#94A3B8', // captions & placeholders
        ok: '#059669', // success / verified
        warn: '#D97706', // pending
        err: '#DC2626', // error / failed
      },
      fontFamily: {
        // System stack for the conference site (self-contained, no licensed
        // font bundled). Geometric-leaning so it echoes itta's TT Norms Pro.
        sans: [
          '"Inter"',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '16px',
        btn: '12px',
        chip: '999px',
        sheet: '20px',
      },
      boxShadow: {
        card: '0 8px 32px rgba(15,23,42,0.08)',
        lift: '0 16px 48px rgba(15,23,42,0.16)',
        glow: '0 18px 50px rgba(138,114,51,0.35)',
      },
      screens: {
        xs: '375px',
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both',
        'float-slow': 'floatSlow 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

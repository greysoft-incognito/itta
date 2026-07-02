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
        // Three red-family tokens, semantically distinct — keep them apart,
        // don't reach for one when you mean another:
        //   coral  → destructive / error / dispute / warning banners
        //   sale   → price-down chips on small product cards
        //   sale-hot → flash-sale banners only; vivid pink-leaning red,
        //              brighter than `sale` so the hero strap pops above
        //              the smaller `sale` pills on the same surface.
        coral: {
          DEFAULT: '#E85D4A',
          light: '#FFF0EE',
        },
        sale: {
          DEFAULT: '#EA0834',
          light: '#FEEBEF',
          hot: '#FF2D55',
        },
        // Soft warm accent used by chips, search bar backdrop, tile bgs, etc.
        warm: '#F4F1EA',
        // ── Tailor-side design language ("Atelier Console") ──────────────
        // The tailor role runs on its own indigo/slate system, fully
        // separate from the client navy/gold. Only tui-* tokens are allowed
        // inside src/pages/tailor and src/components/tailor.
        // See .claude/DESIGN_SYSTEM.md.
        tui: {
          accent: { DEFAULT: '#4F46E5', deep: '#3730A3' }, // interaction (~10%)
          slate: '#64748B', // secondary/outlined actions
          panel: '#F8FAFC', // card & section backgrounds
          line: '#E2E8F0', // dividers & borders
          ink: '#0F172A', // titles & headings
          body: '#475569', // body text & subtitles
          mute: '#94A3B8', // captions & placeholders
          ok: '#059669', // verified / paid only
          warn: '#D97706', // pending only
          err: '#DC2626', // failed / cancelled only
        },
        ink: {
          1: '#0A0F1A',
          2: '#3A4A5C',
          3: '#7A8A9C',
        },
        line: '#E0DDD5',
      },
      fontFamily: {
        // TT Norms Pro — geometric sans with crisp, unambiguous numerals.
        // Same family for body + display: keeps the visual system tight,
        // weight (700-900) carries the headline emphasis. Self-hosted from
        // public/fonts/TTF — see @font-face in src/styles/index.css.
        display: ['"TT Norms Pro"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        sans: ['"TT Norms Pro"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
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

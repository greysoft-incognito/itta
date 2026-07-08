<script setup lang="ts">
// The one tailor-side icon family (DESIGN_SYSTEM.md §3.6): Lucide-geometry
// inline SVG, 24 viewBox, stroke 1.75 (2 when active/emphasized), round
// caps/joins, fill none. Every glyph is path data only — circles are drawn
// as arc commands — so the template stays a single <path> loop. Add new
// glyphs here; never introduce a second icon family on tailor surfaces.

export type TIconName =
  | 'home'
  | 'inbox'
  | 'scissors'
  | 'hanger'
  | 'user'
  | 'arrow-left'
  | 'bell'
  | 'search'
  | 'wallet'
  | 'plus'
  | 'chevron-right'
  | 'star'
  | 'megaphone'
  | 'bag'
  | 'clock'
  | 'ruler'
  | 'x'
  | 'check'
  | 'shield'
  | 'grid'
  | 'gear'
  | 'map-pin'
  | 'chat'
  | 'info'
  | 'checks'
  | 'paperclip'
  | 'send'
  | 'alert'
  | 'ellipsis'
  | 'eye'
  | 'bookmark'
  | 'archive'
  | 'trash'
  | 'pencil';

interface Props {
  name: TIconName;
  size?: number;
  strokeWidth?: number;
}

withDefaults(defineProps<Props>(), { size: 24, strokeWidth: 1.75 });

const GLYPHS: Record<TIconName, string[]> = {
  home: [
    'M3 10.75 12 3.5l9 7.25',
    'M5.25 9.5V19.5a1.5 1.5 0 0 0 1.5 1.5h10.5a1.5 1.5 0 0 0 1.5-1.5V9.5',
    'M9.75 21v-5a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1v5',
  ],
  inbox: [
    'M22 12.5h-5.5l-1.75 3h-5.5l-1.75-3H2',
    'M5.3 5.2 2 12.5V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.5L18.7 5.2A2 2 0 0 0 16.9 4H7.1a2 2 0 0 0-1.8 1.2Z',
  ],
  scissors: [
    'M8.5 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    'M8.5 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    'M20 4 8.12 15.88',
    'M14.47 14.48 20 20',
    'M8.12 8.12 12 12',
  ],
  hanger: [
    'M12 8.5V7a2 2 0 1 1 2-2',
    'm12 8.5 8.2 5.35a1.55 1.55 0 0 1-.85 2.85H4.65a1.55 1.55 0 0 1-.85-2.85L12 8.5Z',
  ],
  user: [
    'M15.75 7.75a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z',
    'M5.25 20.25c.7-3.3 3.4-5.5 6.75-5.5s6.05 2.2 6.75 5.5',
  ],
  'arrow-left': ['M19 12H5', 'm11 18-6-6 6-6'],
  bell: [
    'M18 8.5a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 14.5 18 8.5Z',
    'M10.25 20a2 2 0 0 0 3.5 0',
  ],
  search: ['M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z', 'm21 21-4.35-4.35'],
  wallet: [
    'M21 12V7H5a2 2 0 0 1 0-4h14v4',
    'M3 5v14a2 2 0 0 0 2 2h16v-5',
    'M18 12a2 2 0 0 0 0 4h4v-4Z',
  ],
  plus: ['M12 5v14', 'M5 12h14'],
  'chevron-right': ['m9 6 6 6-6 6'],
  star: ['m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8L12 3Z'],
  megaphone: ['m3 11 18-5v12L3 14v-3Z', 'M11.6 16.8a3 3 0 1 1-5.8-1.6'],
  bag: ['M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z', 'M3 6h18', 'M16 10a4 4 0 0 1-8 0'],
  clock: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', 'M12 7v5l3 2'],
  ruler: [
    'M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z',
    'm14.5 12.5 2-2',
    'm11.5 9.5 2-2',
    'm8.5 15.5 2-2',
  ],
  x: ['M18 6 6 18', 'm6 6 12 12'],
  check: ['m4.5 12.5 5 5 10-11'],
  shield: [
    'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1v7Z',
  ],
  grid: [
    'M3.5 5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 10.5 5v4A1.5 1.5 0 0 1 9 10.5H5A1.5 1.5 0 0 1 3.5 9V5Z',
    'M13.5 5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 20.5 5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 13.5 9V5Z',
    'M13.5 15a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4Z',
    'M3.5 15A1.5 1.5 0 0 1 5 13.5h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 9 20.5H5A1.5 1.5 0 0 1 3.5 19v-4Z',
  ],
  gear: [
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z',
  ],
  'map-pin': [
    'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z',
    'M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  ],
  chat: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z'],
  info: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', 'M12 16v-4', 'M12 8h.01'],
  checks: ['m2 12 5 5 7-9', 'M10 17h5l7-9'],
  paperclip: [
    'M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48',
  ],
  send: ['M22 2 11 13', 'm22 2-7 20-4-9-9-4 20-7Z'],
  alert: [
    'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z',
    'M12 9v4',
    'M12 17h.01',
  ],
  ellipsis: [
    'M6 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
    'M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
    'M20 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  ],
  eye: [
    'M2.5 12S6 5.75 12 5.75 21.5 12 21.5 12 18 18.25 12 18.25 2.5 12 2.5 12Z',
    'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  ],
  bookmark: ['m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z'],
  archive: [
    'M3 4a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4Z',
    'M4.5 8v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8',
    'M10 12h4',
  ],
  trash: [
    'M3 6h18',
    'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
    'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
    'M10 11v6',
    'M14 11v6',
  ],
  pencil: ['M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3Z', 'm15 5 4 4'],
};
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="(d, i) in GLYPHS[name]" :key="i" :d="d" />
  </svg>
</template>

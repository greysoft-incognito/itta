# Icons

Single source of truth for SVG icons used across the app.

## Conventions

Each icon is one Vue SFC with this shape:

```vue
<script setup lang="ts">
withDefaults(defineProps<{ size?: number | string }>(), { size: 16 });
</script>
<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <!-- paths -->
  </svg>
</template>
```

- Always `viewBox="0 0 24 24"`.
- Always `stroke="currentColor"` so you can colour the icon with Tailwind
  text/stroke classes (`class="stroke-navy-1"`, `class="text-coral"`, …).
- Outline-style by default. Filled variants get a separate component with the
  `Filled` suffix (e.g. `IconHeart.vue` outline / `IconHeartFilled.vue`).
- The default `size` is 16. Pass `:size="20"` etc. for larger.
- Class is passed through automatically by Vue 3 — `<IconBell class="stroke-coral" />`
  just works.

## Categories

Files are flat (no nested folders) and named `Icon{PascalCase}.vue` so
import paths stay short and TS auto-import works. Use grep on the filename
prefix to scan a category:

- **Navigation:** `IconArrowLeft`, `IconArrowRight`, `IconChevronRight`,
  `IconHome`, `IconBack`
- **Status / signal:** `IconBell`, `IconCheck`, `IconX`, `IconClock`,
  `IconAlert`, `IconShield`
- **Engagement:** `IconHeart`, `IconHeartFilled`, `IconStar`, `IconStarFilled`,
  `IconShare`, `IconMessage`
- **Commerce / domain:** `IconBox` (orders), `IconRuler` (sizes),
  `IconGift` (rewards), `IconCoin`, `IconShop` (marketplace),
  `IconSearch`, `IconScissors`
- **User:** `IconUser`, `IconUserPlus`

## Adding a new icon

1. Drop a new `Icon{Name}.vue` in this folder following the template above.
2. Import directly where used: `import IconFoo from '@/components/icons/IconFoo.vue';`

## Migration status

The home page header + quick-nav row use the icon components. The rest of the
app still has inline SVGs from before R9 and is being migrated as we touch
each page. No big-bang sweep — replace as you edit.

<script setup lang="ts">
interface Props {
  /** Built-in illustration to render */
  icon?:
    | 'wishlist'
    | 'orders'
    | 'posts'
    | 'search'
    | 'notifications'
    | 'inbox'
    | 'fabric'
    | 'measure'
    | 'generic';
  title: string;
  body?: string;
  /** Vertical padding amount */
  pad?: 'sm' | 'md' | 'lg';
}
const props = withDefaults(defineProps<Props>(), {
  icon: 'generic',
  body: '',
  pad: 'md',
});
const padClass: Record<NonNullable<Props['pad']>, string> = {
  sm: 'py-8',
  md: 'py-14',
  lg: 'py-20',
};
</script>

<template>
  <div :class="['flex flex-col items-center text-center px-6', padClass[props.pad]]">
    <div class="w-24 h-24 rounded-full bg-cui-panel grid place-items-center mb-4">
      <svg
        viewBox="0 0 48 48"
        class="w-12 h-12 fill-none stroke-cui-mute"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <template v-if="icon === 'wishlist'">
          <path
            d="M24 41 L 8 25 a 8 8 0 0 1 11.3 -11.3 L 24 18.5 l 4.7 -4.7 a 8 8 0 0 1 11.3 11.3 L 24 41 z"
          />
        </template>
        <template v-else-if="icon === 'orders'">
          <rect x="6" y="6" width="36" height="36" rx="3" />
          <path d="M 6 18 L 42 18 M 18 42 L 18 18" />
          <circle cx="34" cy="30" r="3" />
        </template>
        <template v-else-if="icon === 'posts'">
          <path
            d="M 42 30 a 4 4 0 0 1 -4 4 H 14 l -8 8 V 10 a 4 4 0 0 1 4 -4 h 28 a 4 4 0 0 1 4 4 z"
          />
          <path d="M 14 18 L 34 18 M 14 26 L 28 26" />
        </template>
        <template v-else-if="icon === 'search'">
          <circle cx="20" cy="20" r="14" />
          <path d="M 42 42 L 30 30" />
          <path d="M 13 20 L 27 20 M 20 13 L 20 27" stroke-dasharray="2 3" opacity="0.4" />
        </template>
        <template v-else-if="icon === 'notifications'">
          <path d="M 38 18 A 14 14 0 0 0 10 18 c 0 14 -6 18 -6 18 h 40 s -6 -4 -6 -18" />
          <path d="M 28 42 a 4 4 0 0 1 -8 0" />
        </template>
        <template v-else-if="icon === 'inbox'">
          <path d="M 44 24 L 32 24 L 28 30 L 20 30 L 16 24 L 4 24" />
          <path
            d="M 10.9 10.2 L 4 24 v 12 a 4 4 0 0 0 4 4 h 32 a 4 4 0 0 0 4 -4 V 24 L 37.1 10.2 A 4 4 0 0 0 33.5 8 H 14.5 a 4 4 0 0 0 -3.6 2.2 z"
          />
        </template>
        <template v-else-if="icon === 'fabric'">
          <path d="M 6 12 Q 12 6 24 12 T 42 12 V 36 Q 36 42 24 36 T 6 36 z" />
          <path d="M 6 20 Q 12 14 24 20 T 42 20 M 6 28 Q 12 22 24 28 T 42 28" opacity="0.5" />
        </template>
        <template v-else-if="icon === 'measure'">
          <rect x="6" y="18" width="36" height="12" rx="2" />
          <path d="M 14 22 L 14 26 M 22 22 L 22 26 M 30 22 L 30 26 M 38 22 L 38 26" />
        </template>
        <template v-else>
          <circle cx="24" cy="24" r="18" />
          <path d="M 24 16 L 24 26 M 24 32 L 24 32.1" />
        </template>
      </svg>
    </div>
    <h3 class="font-display text-lg text-cui-ink font-bold">{{ title }}</h3>
    <p v-if="body" class="text-sm text-cui-body mt-1.5 max-w-xs leading-relaxed">{{ body }}</p>
    <div v-if="$slots.default" class="mt-4">
      <slot />
    </div>
  </div>
</template>

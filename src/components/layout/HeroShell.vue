<script setup lang="ts">
// HeroShell, a dark ink-gradient hero block + a *transparent* sticky action bar
// that floats over it. The hero extends UP behind the action bar (via negative
// margin) so the hero's doodles + gradient read as one continuous component.
//
// Scroll behaviour:
//   • Progress 0..1 computed against the hero's scrolled-out portion.
//   • Header bg is white with opacity = progress (transparent → solid).
//   • Once progress ≥ 0.5 the icons/title flip from light → dark so they stay
//     readable against the white backdrop.
//   • Solid + slight blur kicks in around 0.85 to match the original "snap" feel.
//
// Use this anywhere a page has:   TopBar + dark hero section.
import { computed, ref } from 'vue';
import BackButton from './BackButton.vue';
import HeroDecor from './HeroDecor.vue';
import { useHeroScrollProgress } from '@/composables/useHeroScrollProgress';

interface Props {
  title?: string;
  backFallback?: string;
  /** CSS background string for the hero (gradient or solid). */
  gradient?: string;
  decorTone?: 'gold' | 'mixed';
  showBack?: boolean;
  /** Hide the HeroDecor doodles entirely. */
  hideDecor?: boolean;
}
withDefaults(defineProps<Props>(), {
  title: '',
  backFallback: '/',
  // Palette-only stops: ink #0F172A with an indigo (#3730A3) cast low down.
  gradient: 'linear-gradient(155deg, #0f172a 0%, #0f172a 55%, #3730a3 165%)',
  decorTone: 'gold',
  showBack: true,
  hideDecor: false,
});

const heroEl = ref<HTMLElement | null>(null);
const { progress, dark } = useHeroScrollProgress(heroEl);
const headerStyle = computed(() => ({
  backgroundColor: `rgba(255, 255, 255, ${progress.value})`,
  backdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  WebkitBackdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  paddingTop: 'max(0.875rem, env(safe-area-inset-top))',
  boxShadow: progress.value > 0.9 ? '0 1px 0 rgba(15,23,42,0.06)' : 'none',
}));
</script>

<template>
  <!-- Sticky header, transparent over the hero, fades to solid white as the
       hero scrolls past. Icons + title flip from white → navy at midpoint. -->
  <header
    :class="[
      'sticky top-0 z-40 px-5 pb-3 flex items-center justify-between transition-colors duration-150',
      dark ? 'text-cui-ink' : 'text-white',
    ]"
    :style="headerStyle"
  >
    <div class="flex items-center min-w-0">
      <slot name="leading" :dark="dark">
        <BackButton v-if="showBack" :fallback="backFallback" :tone="dark ? 'light' : 'dark'" />
        <span v-else class="w-9 h-9" />
      </slot>
    </div>
    <h1 v-if="title" class="text-base font-bold truncate max-w-[55%]">{{ title }}</h1>
    <span v-else-if="!$slots.leading" class="w-9 h-9" />
    <div class="flex items-center gap-2">
      <slot name="action" :dark="dark" />
      <span v-if="!$slots.action" class="w-9 h-9" />
    </div>
  </header>

  <!-- Hero block, extends UP behind the action bar via negative margin, so the
       gradient + HeroDecor doodles read as one component with the nav above. -->
  <section
    ref="heroEl"
    class="relative overflow-hidden text-white px-5 pb-6"
    :style="{
      background: gradient,
      marginTop: 'calc(-1 * (max(0.875rem, env(safe-area-inset-top)) + 3rem))',
      paddingTop: 'calc(max(0.875rem, env(safe-area-inset-top)) + 3.5rem)',
    }"
  >
    <HeroDecor v-if="!hideDecor" :tone="decorTone" />
    <div class="relative z-10">
      <slot />
    </div>
  </section>
</template>

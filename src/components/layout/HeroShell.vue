<script setup lang="ts">
// HeroShell — a navy-gradient hero block + a *transparent* sticky action bar that
// floats over it. The hero extends UP behind the action bar (via negative margin)
// so the hero's doodles + gradient read as one continuous component. Once the
// user scrolls past the hero, the action bar fades to a solid backdrop so it stays
// legible against the cream content below.
//
// Use this anywhere a page has the pattern:
//   <TopBar ... />
//   <section class="bg-navy-gradient">...</section>
// Replace both with:
//   <HeroShell title="X" back-fallback="..." :gradient="..." :decor-tone="...">
//     <!-- hero body: avatar, stats, anything -->
//   </HeroShell>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import BackButton from './BackButton.vue';
import HeroDecor from './HeroDecor.vue';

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
const props = withDefaults(defineProps<Props>(), {
  title: '',
  backFallback: '/',
  gradient: 'linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%)',
  decorTone: 'gold',
  showBack: true,
  hideDecor: false,
});

const heroEl = ref<HTMLElement | null>(null);
const scrolled = ref(false);

function update() {
  if (!heroEl.value) return;
  // Once the hero's bottom edge passes the top of the viewport, the action bar
  // is over non-navy content and needs a solid backdrop to stay legible.
  scrolled.value = heroEl.value.getBoundingClientRect().bottom <= 0;
}

onMounted(() => {
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', update);
  window.removeEventListener('resize', update);
});
</script>

<template>
  <!-- Transparent sticky action bar — sits OVER the hero; the doodles + gradient
       show through. Gains a solid backdrop after the hero has scrolled past. -->
  <header
    :class="[
      'sticky top-0 z-40 px-5 pb-3 flex items-center justify-between text-white transition-colors duration-200',
      scrolled ? 'bg-navy-1/95 backdrop-blur-md' : 'bg-transparent',
    ]"
    style="padding-top: max(0.875rem, env(safe-area-inset-top))"
  >
    <BackButton v-if="showBack" :fallback="backFallback" tone="dark" />
    <span v-else class="w-9 h-9" />
    <h1 v-if="title" class="text-base font-bold truncate max-w-[55%]">{{ title }}</h1>
    <span v-else class="w-9 h-9" />
    <div class="flex items-center gap-2">
      <slot name="action" />
      <span v-if="!$slots.action" class="w-9 h-9" />
    </div>
  </header>

  <!-- Hero block — extends UP behind the action bar via negative margin, so the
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

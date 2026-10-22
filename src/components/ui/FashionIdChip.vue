<script setup lang="ts">
// THE affordance for a rendered Fashion ID: tap to copy. One consistent
// pattern everywhere an ID shows (order/rental/catalog/post/profile
// surfaces) instead of ad-hoc plain-text spans. `tone` adapts to light
// or dark (hero) backgrounds.
import IconCopy from '@/components/icons/IconCopy.vue';
import { copyToClipboard } from '@/utils/clipboard';
import { useUiStore } from '@/stores/ui';

const props = withDefaults(
  defineProps<{
    id: string;
    /** 'dark' renders light-on-dark for hero shells; 'accent' matches
     *  the profile hero's branded ID styling. */
    tone?: 'light' | 'dark' | 'accent';
  }>(),
  { tone: 'light' },
);

const ui = useUiStore();

async function copy() {
  const ok = await copyToClipboard(props.id);
  ui.toast(
    ok ? 'Fashion ID copied' : 'Copy failed, long-press to copy manually',
    ok ? 'success' : 'info',
  );
}
</script>

<template>
  <button
    type="button"
    :class="[
      'inline-flex items-center gap-1 align-baseline transition-colors',
      tone === 'dark' && 'text-white/70 hover:text-white',
      tone === 'light' && 'text-cui-mute hover:text-cui-ink',
      tone === 'accent' && 'text-cui-accent-deep hover:text-cui-accent tracking-[0.22em]',
    ]"
    :aria-label="`Copy Fashion ID ${id}`"
    @click.stop.prevent="copy"
  >
    <span class="tabular-nums font-semibold tracking-wide text-inherit">{{ id }}</span>
    <IconCopy :size="12" class="shrink-0 opacity-70" />
  </button>
</template>

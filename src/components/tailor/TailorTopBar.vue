<script setup lang="ts">
import { useRouter } from 'vue-router';
import TIcon from '@/components/tailor/icons/TIcon.vue';

// Nested-page chrome (DESIGN_SYSTEM.md §3.4): sticky blur bar, 56px row,
// back icon-button, truncating H2 title, right-side `actions` slot.
// Root tabs never use this — they open with the Studio hero instead.
interface Props {
  title?: string;
  /** Hide the back button (rare — confirmation-style pages). */
  back?: boolean;
  /** Deep-link fallback target — used ONLY when there is no history entry
   *  to pop (fresh tab, shared URL). With history present, back always
   *  returns to the immediate previous page. */
  to?: string;
}
const props = withDefaults(defineProps<Props>(), { title: '', back: true, to: '' });

const router = useRouter();
function goBack() {
  const back = (window.history.state as Record<string, unknown> | null)?.back;
  if (typeof back === 'string' && back) router.back();
  else if (props.to) void router.push(props.to);
  else router.back();
}
</script>

<template>
  <header class="tui-top-bar">
    <div class="h-14 px-3 flex items-center gap-1">
      <button v-if="back" type="button" class="tui-icon-btn" aria-label="Back" @click="goBack">
        <TIcon name="arrow-left" :size="22" />
      </button>
      <h1 class="tui-h2 flex-1 truncate">{{ title }}</h1>
      <div class="flex items-center gap-1">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

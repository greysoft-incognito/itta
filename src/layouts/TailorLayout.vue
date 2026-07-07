<script setup lang="ts">
import { computed, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import TailorBottomNav from '@/components/tailor/TailorBottomNav.vue';
import { parentPushed, consumeTabNav, isPushableBack } from '@/components/tailor/tailorShell';

// The tailor shell runs on the "Atelier Console" language (tui-* tokens),
// separate from the shared itta-* chrome — see .claude/DESIGN_SYSTEM.md.
//
// Bottom nav shows on root tab pages only — and only when the visit is in
// "parent" mode. A root page reached from an in-page control elsewhere
// ("pushed" mode) hides the nav and shows a back button instead, so the
// user can return to the page they came from. Nested pages reclaim the
// bottom edge for a contextual action bar. The bottom padding is
// unconditional: either bar may occupy the bottom and both are ~the same
// height, so the padding keeps content from sliding under whichever one
// is rendered.
const ROOTS = [
  '/tailor',
  '/tailor/requests',
  '/tailor/jobs',
  '/tailor/listings',
  '/tailor/profile',
];
const route = useRoute();

// Classify every arrival at a root path as parent vs pushed:
//  - a bottom-nav tap (one-shot flag from TailorBottomNav) → parent;
//  - an entry we stamped before (refresh, back/forward) → its stamped mode;
//  - otherwise pushed exactly when the entry was PUSHED here (in-page
//    control) and there is a real page to go back to. Replaced entries
//    (state.replaced) never count: login/logout redirects and
//    end-of-flow replaces inherit a stale `back` from the entry they
//    overwrote, which is not a page the user just came from.
// The mode is stamped onto history.state so the entry keeps it for later
// traversals.
watch(
  () => route.fullPath,
  () => {
    const viaTab = consumeTabNav();
    if (!ROOTS.includes(route.path)) {
      parentPushed.value = false;
      return;
    }
    const st = (window.history.state ?? {}) as Record<string, unknown>;
    const pushed = viaTab
      ? false
      : typeof st.tuiPushed === 'boolean'
        ? st.tuiPushed
        : !st.replaced && isPushableBack(st.back);
    parentPushed.value = pushed;
    if (st.tuiPushed !== pushed) {
      window.history.replaceState({ ...st, tuiPushed: pushed }, '');
    }
  },
  { immediate: true },
);

const showNav = computed(() => ROOTS.includes(route.path) && !parentPushed.value);
</script>

<template>
  <div class="min-h-screen bg-white pb-[calc(80px+env(safe-area-inset-bottom))]">
    <!-- Cache every visited URL — see ClientLayout for rationale. -->
    <RouterView v-slot="{ Component, route: r }">
      <KeepAlive :max="20">
        <component :is="Component" :key="r.fullPath" />
      </KeepAlive>
    </RouterView>
    <TailorBottomNav v-if="showNav" />
  </div>
</template>

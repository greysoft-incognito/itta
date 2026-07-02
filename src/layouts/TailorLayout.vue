<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import TailorBottomNav from '@/components/tailor/TailorBottomNav.vue';

// The tailor shell runs on the "Atelier Console" language (tui-* tokens),
// separate from the shared itta-* chrome — see .claude/DESIGN_SYSTEM.md.
//
// Bottom nav shows on root tab pages only. Nested pages reclaim the bottom
// edge for a contextual action bar. The bottom padding is unconditional:
// either bar may occupy the bottom and both are ~the same height, so the
// padding keeps content from sliding under whichever one is rendered.
const ROOTS = [
  '/tailor',
  '/tailor/requests',
  '/tailor/jobs',
  '/tailor/listings',
  '/tailor/profile',
];
const route = useRoute();
const isRoot = computed(() => ROOTS.includes(route.path));
</script>

<template>
  <div class="min-h-screen bg-white pb-[calc(80px+env(safe-area-inset-bottom))]">
    <!-- Cache every visited URL — see ClientLayout for rationale. -->
    <RouterView v-slot="{ Component, route: r }">
      <KeepAlive :max="20">
        <component :is="Component" :key="r.fullPath" />
      </KeepAlive>
    </RouterView>
    <TailorBottomNav v-if="isRoot" />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { parentPushed } from '@/components/tailor/tailorShell';

// Back affordance for "pushed" parent pages (see tailorShell.ts): renders
// only when the current root-tab page was reached from another page rather
// than a bottom-nav tab. History-back by definition returns to the
// initiating page.
const router = useRouter();
</script>

<template>
  <button
    v-if="parentPushed"
    type="button"
    class="tui-icon-btn -ml-2"
    aria-label="Back"
    @click="router.back()"
  >
    <TIcon name="arrow-left" :size="22" />
  </button>
</template>

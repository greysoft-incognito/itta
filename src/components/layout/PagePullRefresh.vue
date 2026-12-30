<script setup lang="ts">
// Pull-to-refresh for a whole routed page. Listens on the layout around it and
// floats the spinner over the page, so sticky headers and fixed bars stay put.
import { onMounted, ref } from 'vue';
import PullSpinner from '@/components/ui/PullSpinner.vue';
import { isBodyScrollLocked } from '@/composables/useBodyScrollLock';
import { usePullToRefresh } from '@/composables/usePullToRefresh';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const props = defineProps<{ onRefresh: () => Promise<void> }>();

const ui = useUiStore();
const indicatorEl = ref<HTMLElement | null>(null);

const { pullDistance, isRefreshing, attach } = usePullToRefresh({
  onRefresh: refresh,
  canPull: () => !isBodyScrollLocked(),
});

async function refresh() {
  try {
    await props.onRefresh();
  } catch (error) {
    toastUserError(ui, error, "Couldn't refresh this page.", 'page:refresh');
  }
}

onMounted(() => {
  const layout = indicatorEl.value?.parentElement;

  if (layout) attach(layout);
});
</script>

<template>
  <div
    ref="indicatorEl"
    role="status"
    class="page-pull-refresh"
    :style="{
      transform: `translate(-50%, ${pullDistance}px)`,
      opacity: Math.min(1, pullDistance / 40),
      transition: pullDistance === 0 ? 'transform 240ms ease, opacity 240ms ease' : 'none',
    }"
  >
    <PullSpinner v-if="pullDistance > 0" />
    <span v-if="isRefreshing" class="sr-only">Refreshing</span>
  </div>
</template>

<style scoped>
.page-pull-refresh {
  position: fixed;
  top: calc(env(safe-area-inset-top) - 44px);
  left: 50%;
  z-index: 55;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 9999px;
  background: #fff;
  box-shadow: 0 2px 10px rgb(15 23 42 / 0.18);
  pointer-events: none;
}
</style>

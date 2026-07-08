<script setup lang="ts">
import { computed } from 'vue';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();

const toasts = computed(() => ui.toasts);

const toneClass: Record<string, string> = {
  info: 'bg-cui-ink text-white',
  success: 'bg-cui-ok text-white',
  warning: 'bg-cui-warn text-white',
  error: 'bg-cui-err text-white',
  // Coin gold is the gamification currency identity — restyled with the
  // gamification overlays pass, not the base palette.
  coin: 'bg-gradient-to-r from-gold to-gold-dark text-navy-1',
};

const iconFor: Record<string, string> = {
  info: 'M12 16v-4M12 8h.01',
  success: 'M20 6L9 17l-5-5',
  warning:
    'M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01',
  error: 'M18 6L6 18M6 6l12 12',
  coin: 'M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
};
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed left-0 right-0 bottom-[100px] z-[80] flex flex-col items-center gap-2 px-5 pointer-events-none"
    >
      <TransitionGroup name="toast">
        <div
          v-for="t in toasts"
          :key="t.id"
          :class="[
            'flex items-center gap-2.5 px-4 py-3 rounded-card shadow-lift max-w-[400px] w-full pointer-events-auto',
            toneClass[t.type ?? 'info'],
          ]"
          @click="ui.dismiss(t.id)"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-current fill-none flex-shrink-0"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle v-if="t.type === 'info' || !t.type" cx="12" cy="12" r="10" />
            <path :d="iconFor[t.type ?? 'info']" />
          </svg>
          <span class="text-sm font-semibold flex-1">{{ t.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.96);
}
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.96);
}
</style>

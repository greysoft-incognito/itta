<script setup lang="ts">
// Popup notifications, redesigned per kind (2026-07-10):
//   info / success / warning, compact fit-content pills, centered above
//     the bottom nav; they size to their message instead of stretching
//     into full-width bars.
//   error, same position but a readable rounded card (errors run longer
//     and may wrap to two lines).
//   coin, a celebratory chip in the CENTER of the screen: minted
//     CoinGlyph + message on the gamification gold, springy pop-in.
//     Gold is the currency's identity (kept from the gamification pass).
// Tap any popup to dismiss it early.
import { computed } from 'vue';
import { useUiStore } from '@/stores/ui';
import CoinGlyph from '@/components/gamification/CoinGlyph.vue';

const ui = useUiStore();

// Coin moments celebrate mid-screen; everything else stacks at the bottom.
const coinToasts = computed(() => ui.toasts.filter((t) => t.type === 'coin'));
const barToasts = computed(() => ui.toasts.filter((t) => t.type !== 'coin'));

const toneClass: Record<string, string> = {
  info: 'bg-cui-ink text-white',
  success: 'bg-cui-ok text-white',
  warning: 'bg-cui-warn text-white',
  error: 'bg-cui-err text-white',
};

const iconFor: Record<string, string> = {
  info: 'M12 16v-4M12 8h.01',
  success: 'M20 6L9 17l-5-5',
  warning:
    'M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01',
  error: 'M18 6L6 18M6 6l12 12',
};
</script>

<template>
  <Teleport to="body">
    <!-- Bottom stack: fit-content pills (error gets a wrappable card). -->
    <div
      class="fixed left-0 right-0 bottom-[100px] z-[80] flex flex-col items-center gap-2 px-5 pointer-events-none"
    >
      <TransitionGroup name="toast">
        <div
          v-for="t in barToasts"
          :key="t.id"
          :class="[
            'flex items-center gap-2 shadow-lift pointer-events-auto w-fit max-w-[85vw]',
            // Long copy wraps, and wrapped text inside a fully-rounded pill
            // reads badly, so errors AND any long message take the card
            // shape; short acknowledgements stay pills.
            t.type === 'error' || t.message.length > 64
              ? 'px-4 py-3 rounded-card'
              : 'pl-3.5 pr-4 py-2.5 rounded-full',
            toneClass[t.type ?? 'info'],
          ]"
          @click="ui.dismiss(t.id)"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none flex-shrink-0"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle v-if="t.type === 'info' || !t.type" cx="12" cy="12" r="10" />
            <path :d="iconFor[t.type ?? 'info']" />
          </svg>
          <span class="text-sm font-semibold leading-5 min-w-0">{{ t.message }}</span>
        </div>
      </TransitionGroup>
    </div>

    <!-- Center stage: coin/reward moments pop mid-screen, sized to their
         content. pointer-events pass through everywhere except the chip. -->
    <div class="fixed inset-0 z-[85] grid place-items-center pointer-events-none px-6">
      <div class="flex flex-col items-center gap-2">
        <TransitionGroup name="coin-toast">
          <div
            v-for="t in coinToasts"
            :key="t.id"
            class="flex items-center gap-2.5 pl-3.5 pr-5 py-3 rounded-full w-fit max-w-full shadow-lift pointer-events-auto bg-gradient-to-r from-gold to-gold-dark text-navy-1"
            @click="ui.dismiss(t.id)"
          >
            <CoinGlyph :size="22" class="shrink-0" />
            <span class="text-sm font-bold leading-5 min-w-0">{{ t.message }}</span>
          </div>
        </TransitionGroup>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* Bottom pills: quick slide-up in, soft fade out. */
.toast-enter-active {
  transition: all 0.22s cubic-bezier(0.32, 0.72, 0, 1);
}
.toast-leave-active {
  transition: all 0.16s ease-in;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
}
.toast-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}

/* Coin chip: springy celebratory pop, drifts up as it leaves. */
.coin-toast-enter-active {
  transition: all 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.coin-toast-leave-active {
  transition: all 0.2s ease-in;
}
.coin-toast-enter-from {
  opacity: 0;
  transform: scale(0.55);
}
.coin-toast-leave-to {
  opacity: 0;
  transform: scale(0.92) translateY(-10px);
}
</style>

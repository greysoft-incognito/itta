<script setup lang="ts">
// Loss-aversion modal. Fires when the user is about to lose their streak ,
// last open was yesterday, streak >= 3. Offers a freeze if any in inventory.
// Centred decorative card matching the InvitePromptSheet pattern: white
// card on dimmed backdrop, hero illustration / headline / body / single
// primary CTA, circular X close-button BELOW the card.
import { computed } from 'vue';
import StreakFlame from '@/components/gamification/StreakFlame.vue';
import IconX from '@/components/icons/IconX.vue';
import Icon from '@/components/icons/Icon.vue';
import type { MomentPrompt } from '@/types/domain';
import { useGamificationStore } from '@/stores/gamification';

interface Props {
  prompt: MomentPrompt;
}
const props = defineProps<Props>();
const emit = defineEmits<{ dismiss: [id: string] }>();

const game = useGamificationStore();
const currentStreak = computed(() =>
  Number(props.prompt.meta?.streak ?? game.streak?.current ?? 0),
);
const freezes = computed(() => game.streak?.freezes ?? 0);

function close() {
  emit('dismiss', props.prompt.id);
}
function useFreeze() {
  if (!game.profile || freezes.value <= 0) return;
  // The engine's applyStreak() consumes a freeze if the gap is exactly 1 day.
  // The next app-open will absorb it; dismissing is enough.
  close();
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[85] bg-cui-ink/70 backdrop-blur-sm grid place-items-center px-6 streak-veil"
      @click.self="close"
    >
      <div class="w-full max-w-xs flex flex-col items-center streak-card">
        <!-- Decorative modal card -->
        <div
          class="w-full bg-white rounded-[28px] overflow-hidden text-center px-6 pt-8 pb-7 shadow-lift"
        >
          <!-- Hero illustration: flame on a soft warn-amber halo -->
          <div class="relative mx-auto w-32 h-32 mb-5">
            <div class="absolute inset-0 rounded-full bg-cui-warn/10" />
            <div
              class="absolute inset-3 rounded-full"
              style="background: radial-gradient(circle, rgba(217, 119, 6, 0.3), transparent 65%)"
            />
            <div class="absolute inset-0 grid place-items-center streak-flame">
              <StreakFlame :days="currentStreak" :freezes="freezes" tone="light" />
            </div>
          </div>

          <h2 class="font-display text-2xl font-bold text-cui-ink leading-tight">
            Don't break your streak
          </h2>
          <p class="text-sm text-cui-body mt-3 leading-relaxed">
            You're on a <b class="text-cui-warn">{{ currentStreak }}-day</b> roll. Open the app today
            to keep your multiplier going.
          </p>

          <!-- Streak strip -->
          <div
            class="mt-5 inline-flex items-center gap-2 bg-gradient-to-r from-cui-warn to-cui-warn/80 rounded-full px-4 py-2 shadow-card"
          >
            <Icon name="fire" :size="18" class="text-white" />
            <span class="text-sm font-bold text-white tabular-nums"
              >{{ currentStreak }}-day streak</span
            >
          </div>

          <button
            v-if="freezes > 0"
            type="button"
            class="mt-6 w-full bg-cui-accent text-white rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] hover:bg-cui-accent-deep"
            @click="useFreeze"
          >
            Use a freeze ({{ freezes }} left)
          </button>
        </div>

        <!-- Close icon, circular, BELOW the card. -->
        <button
          type="button"
          class="mt-5 w-11 h-11 rounded-full border-2 border-white/70 text-white grid place-items-center hover:bg-white/10 transition-colors"
          aria-label="Dismiss"
          @click="close"
        >
          <IconX :size="18" />
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.streak-veil {
  animation: veil-fade 220ms ease-out;
}
.streak-card {
  animation: card-pop 360ms cubic-bezier(0.18, 0.8, 0.2, 1.1);
}
.streak-flame {
  animation: flame-shake 600ms ease-in-out 240ms;
}
@keyframes veil-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes card-pop {
  0% {
    opacity: 0;
    transform: scale(0.85) translateY(20px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
@keyframes flame-shake {
  0%,
  100% {
    transform: rotate(0);
  }
  20% {
    transform: rotate(-7deg);
  }
  40% {
    transform: rotate(6deg);
  }
  60% {
    transform: rotate(-4deg);
  }
  80% {
    transform: rotate(3deg);
  }
}
</style>

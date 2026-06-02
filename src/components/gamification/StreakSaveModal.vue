<script setup lang="ts">
// Loss-aversion modal. Fires when the user is about to lose their streak —
// last open was yesterday, streak >= 3. Offers a freeze if any in inventory.
import { computed } from 'vue';
import StreakFlame from '@/components/gamification/StreakFlame.vue';
import type { MomentPrompt } from '@/types/domain';
import { useGamificationStore } from '@/stores/gamification';

interface Props {
  prompt: MomentPrompt;
}
const props = defineProps<Props>();
const emit = defineEmits<{ dismiss: [id: string] }>();

const game = useGamificationStore();
const currentStreak = computed(() => Number(props.prompt.meta?.streak ?? game.streak?.current ?? 0));
const freezes = computed(() => game.streak?.freezes ?? 0);

function close() {
  emit('dismiss', props.prompt.id);
}
function useFreeze() {
  if (!game.profile || freezes.value <= 0) return;
  // The engine's applyStreak() consumes a freeze if the gap is exactly 1 day.
  // Surface the freeze as a "saved" toast; the next app-open will consume it.
  close();
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[85] bg-navy-1/80 backdrop-blur-md grid place-items-end sm:place-items-center px-0 sm:px-6 streak-save-veil"
      @click.self="close"
    >
      <div
        class="bg-white rounded-t-sheet sm:rounded-card w-full sm:max-w-sm px-6 pt-6 pb-7"
        style="padding-bottom: max(1.75rem, env(safe-area-inset-bottom))"
      >
        <div class="flex justify-center mb-2 streak-save-flame">
          <StreakFlame :days="currentStreak" :freezes="freezes" tone="light" />
        </div>
        <h2 class="text-center font-display text-2xl font-extrabold text-ink-1 mt-2">
          Don't break your streak
        </h2>
        <p class="text-center text-sm text-ink-2 mt-2 leading-relaxed">
          You're on a <b class="text-coral">{{ currentStreak }}-day</b> roll. Open the app today
          to keep your multiplier going.
        </p>
        <div class="grid gap-2 mt-6">
          <button
            v-if="freezes > 0"
            type="button"
            class="w-full bg-gold text-navy-1 font-extrabold text-sm rounded-btn py-3 hover:brightness-105 transition"
            @click="useFreeze"
          >
            Use a freeze ({{ freezes }} left)
          </button>
          <button
            type="button"
            class="w-full bg-navy-1 text-white font-extrabold text-sm rounded-btn py-3"
            @click="close"
          >
            I'll open later
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.streak-save-veil { animation: veil-fade 200ms ease-out; }
.streak-save-flame { animation: flame-shake 600ms ease-in-out; }
@keyframes veil-fade {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes flame-shake {
  0%, 100% { transform: rotate(0); }
  20%      { transform: rotate(-7deg); }
  40%      { transform: rotate(6deg); }
  60%      { transform: rotate(-4deg); }
  80%      { transform: rotate(3deg); }
}
</style>

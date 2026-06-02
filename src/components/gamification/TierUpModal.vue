<script setup lang="ts">
// Full-screen reveal when the user crosses a tier boundary. Big badge,
// "You're a [Tier]" headline, the coin bonus from the engine, single CTA.
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import TierBadge from '@/components/gamification/TierBadge.vue';
import type { MomentPrompt, TierDef } from '@/types/domain';

interface Props {
  prompt: MomentPrompt;
  tier: TierDef | null;
}
const props = defineProps<Props>();
const emit = defineEmits<{ dismiss: [id: string] }>();

const router = useRouter();
const coinBonus = computed(() => Number(props.prompt.meta?.coinBonus ?? 0));

function close() {
  emit('dismiss', props.prompt.id);
}
function keepGoing() {
  close();
  if (props.prompt.ctaHref) void router.push(props.prompt.ctaHref);
  else void router.push('/rewards');
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[85] bg-navy-1/85 backdrop-blur-md grid place-items-center px-6 tier-up-veil"
      @click.self="close"
    >
      <div class="text-center max-w-xs">
        <div class="tier-up-badge inline-block">
          <TierBadge :tier="tier" size="lg" glow />
        </div>
        <div class="text-[10px] font-extrabold text-gold tracking-[0.2em] mt-5">
          TIER REACHED
        </div>
        <h2 class="font-display text-3xl text-white font-extrabold mt-1">
          You're {{ tier?.label ?? 'levelled up' }}
        </h2>
        <p v-if="prompt.body" class="text-sm text-white/70 mt-3 leading-relaxed">
          {{ prompt.body }}
        </p>
        <div v-if="coinBonus > 0" class="mt-5 inline-flex items-center gap-2 bg-gold/15 border border-gold/40 rounded-full px-4 py-2">
          <span class="text-2xl">🪙</span>
          <span class="text-base font-extrabold text-gold font-display">+{{ coinBonus }} coins</span>
        </div>
        <div class="grid gap-2 mt-7">
          <button
            type="button"
            class="w-full bg-gold text-navy-1 font-extrabold text-sm rounded-btn py-3 hover:brightness-105 transition"
            @click="keepGoing"
          >
            {{ prompt.ctaLabel ?? 'Keep going' }}
          </button>
          <button
            type="button"
            class="w-full text-white/60 font-bold text-xs py-2 hover:text-white"
            @click="close"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.tier-up-veil {
  animation: veil-fade 220ms ease-out;
}
.tier-up-badge {
  animation: badge-pop 600ms cubic-bezier(0.18, 0.8, 0.2, 1.2);
}
@keyframes veil-fade {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes badge-pop {
  0%   { transform: scale(0.4); opacity: 0; }
  60%  { transform: scale(1.1); opacity: 1; }
  100% { transform: scale(1); }
}
</style>

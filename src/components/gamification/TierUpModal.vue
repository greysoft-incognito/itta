<script setup lang="ts">
// Centred decorative modal when the user crosses a tier boundary. Matches
// the InvitePromptSheet pattern: white card on dimmed backdrop, hero badge
// halo, eyebrow + serif headline, coin reward strip, single primary CTA,
// circular X close-button BELOW the card.
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import TierBadge from '@/components/gamification/TierBadge.vue';
import IconX from '@/components/icons/IconX.vue';
import Icon from '@/components/icons/Icon.vue';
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
      class="fixed inset-0 z-[85] bg-cui-ink/70 backdrop-blur-sm grid place-items-center px-6 tier-veil"
      @click.self="close"
    >
      <div class="w-full max-w-xs flex flex-col items-center tier-card">
        <!-- Decorative modal card -->
        <div
          class="w-full bg-white rounded-[28px] overflow-hidden text-center px-6 pt-8 pb-7 shadow-lift"
        >
          <!-- Hero illustration: tier badge floating on a soft accent halo.
               The badge itself keeps its tier-metal colours. -->
          <div class="relative mx-auto w-32 h-32 mb-5">
            <div class="absolute inset-0 rounded-full bg-cui-accent/10" />
            <div
              class="absolute inset-3 rounded-full"
              style="background: radial-gradient(circle, rgba(79, 70, 229, 0.3), transparent 65%)"
            />
            <div class="absolute inset-0 grid place-items-center tier-badge-pop">
              <TierBadge :tier="tier" size="lg" glow />
            </div>
            <Icon name="sparkle" :size="22" class="absolute top-2 right-4 text-cui-accent" />
            <Icon name="sparkle" :size="18" class="absolute bottom-3 left-3 text-cui-accent" />
          </div>

          <div class="text-xs font-medium text-cui-accent-deep tracking-[0.2em]">TIER REACHED</div>
          <h2 class="font-display text-2xl font-bold text-cui-ink mt-1 leading-tight">
            You're {{ tier?.label ?? 'levelled up' }}
          </h2>
          <p v-if="prompt.body" class="text-sm text-cui-body mt-3 leading-relaxed">
            {{ prompt.body }}
          </p>

          <!-- Coin bonus strip -->
          <div
            v-if="coinBonus > 0"
            class="mt-5 inline-flex items-center gap-2 bg-gradient-to-r from-gold to-gold-dark rounded-full px-4 py-2 shadow-card"
          >
            <Icon name="coin" :size="18" class="text-cui-ink" />
            <span class="text-sm font-bold text-cui-ink">+{{ coinBonus }} coins</span>
          </div>

          <button
            type="button"
            class="mt-6 w-full bg-cui-accent text-white rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] hover:bg-cui-accent-deep"
            @click="keepGoing"
          >
            {{ prompt.ctaLabel ?? 'Keep going' }}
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
.tier-veil {
  animation: veil-fade 220ms ease-out;
}
.tier-card {
  animation: card-pop 360ms cubic-bezier(0.18, 0.8, 0.2, 1.1);
}
.tier-badge-pop {
  animation: badge-pop 600ms cubic-bezier(0.18, 0.8, 0.2, 1.2);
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
@keyframes badge-pop {
  0% {
    transform: scale(0.4);
    opacity: 0;
  }
  60% {
    transform: scale(1.1);
    opacity: 1;
  }
  100% {
    transform: scale(1);
  }
}
</style>

<script setup lang="ts">
// Centred decorative modal fired at peak moments (post tier-up, post 5★,
// post order-completed). Big celebratory card in the middle of the screen,
// dimmed backdrop, single primary CTA, and a clear close-icon below the
// card. (Was a bottom sheet; rebuilt per design feedback.)
import { useRouter } from 'vue-router';
import IconX from '@/components/icons/IconX.vue';
import Icon from '@/components/icons/Icon.vue';
import type { MomentPrompt } from '@/types/domain';

interface Props {
  prompt: MomentPrompt;
}
const props = defineProps<Props>();
const emit = defineEmits<{ dismiss: [id: string] }>();

const router = useRouter();

function close() {
  emit('dismiss', props.prompt.id);
}
function openInvite() {
  emit('dismiss', props.prompt.id);
  void router.push(props.prompt.ctaHref ?? '/rewards/invite');
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[85] bg-cui-ink/70 backdrop-blur-sm grid place-items-center px-6 invite-veil"
      @click.self="close"
    >
      <div class="w-full max-w-xs flex flex-col items-center invite-card">
        <!-- Decorative modal card -->
        <div
          class="w-full bg-white rounded-[28px] overflow-hidden text-center px-6 pt-8 pb-7 shadow-lift"
        >
          <!-- Hero illustration: stacked gift / sparkle motif on a soft halo -->
          <div class="relative mx-auto w-32 h-32 mb-5">
            <div class="absolute inset-0 rounded-full bg-cui-accent/10" />
            <div
              class="absolute inset-3 rounded-full"
              style="background: radial-gradient(circle, rgba(79, 70, 229, 0.3), transparent 65%)"
            />
            <div class="absolute inset-0 grid place-items-center text-cui-accent">
              <Icon name="bow" :size="64" />
            </div>
            <Icon name="sparkle" :size="24" class="absolute top-1 right-3 text-cui-accent" />
            <Icon name="sparkle" :size="20" class="absolute bottom-2 left-2 text-cui-accent" />
          </div>

          <h2 class="font-display text-2xl font-bold text-cui-ink leading-tight">
            {{ prompt.title || 'Earn coins together' }}
          </h2>
          <p class="text-sm text-cui-body mt-3 leading-relaxed">
            {{
              prompt.body ||
              'Share your Fashion ID. You both earn coins when they place their first order.'
            }}
          </p>

          <!-- Reward strip -->
          <div
            class="mt-5 inline-flex items-center gap-2 bg-gradient-to-r from-gold to-gold-dark rounded-full px-4 py-2 shadow-card"
          >
            <Icon name="coin" :size="18" class="text-cui-ink" />
            <span class="text-sm font-bold text-cui-ink">+250 coins each</span>
          </div>

          <button
            type="button"
            class="mt-6 w-full bg-cui-accent text-white rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] hover:bg-cui-accent-deep"
            @click="openInvite"
          >
            {{ prompt.ctaLabel ?? 'Claim now' }}
          </button>
        </div>

        <!-- Close icon, circular, BELOW the card (matches the reference). -->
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
.invite-veil {
  animation: veil-fade 220ms ease-out;
}
.invite-card {
  animation: card-pop 360ms cubic-bezier(0.18, 0.8, 0.2, 1.1);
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
</style>

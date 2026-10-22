<script setup lang="ts">
// Small inline banner, quiet by design, lives above the bottom nav.
// Fires when claimable quest count crosses 0 → 1+, suppressed once dismissed.
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import Icon from '@/components/icons/Icon.vue';
import type { MomentPrompt } from '@/types/domain';

interface Props {
  prompt: MomentPrompt;
}
const props = defineProps<Props>();
const emit = defineEmits<{ dismiss: [id: string] }>();

const router = useRouter();
const count = computed(() => Number(props.prompt.meta?.count ?? 1));

function open() {
  emit('dismiss', props.prompt.id);
  void router.push(props.prompt.ctaHref ?? '/rewards');
}
function close() {
  emit('dismiss', props.prompt.id);
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed left-0 right-0 bottom-[96px] z-[78] px-4 pointer-events-none nudge-slide">
      <div
        class="max-w-[420px] mx-auto bg-cui-ink text-white rounded-card px-3.5 py-2.5 flex items-center gap-2.5 shadow-lift pointer-events-auto cursor-pointer hover:bg-cui-ink/90 transition-colors"
        @click="open"
      >
        <!-- Coin ring keeps the gamification gold identity. -->
        <span
          class="w-8 h-8 rounded-full bg-gold grid place-items-center flex-shrink-0 text-cui-ink"
        >
          <Icon name="coin" :size="16" />
        </span>
        <div class="flex-1 min-w-0">
          <div class="text-[13px] font-bold leading-tight">
            {{ count }} reward{{ count === 1 ? '' : 's' }} ready
          </div>
          <div class="text-[10px] text-white/60 mt-0.5">{{ prompt.body ?? 'Tap to claim' }}</div>
        </div>
        <span class="text-[10px] leading-4 font-medium text-gold tracking-wide">CLAIM ›</span>
        <button
          type="button"
          class="text-white/40 hover:text-white p-1"
          aria-label="Dismiss"
          @click.stop="close"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-3.5 h-3.5 stroke-current fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.nudge-slide {
  animation: nudge-in 360ms cubic-bezier(0.18, 0.8, 0.2, 1.1);
}
@keyframes nudge-in {
  from {
    opacity: 0;
    transform: translateY(28px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>

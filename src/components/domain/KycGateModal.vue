<script setup lang="ts">
// Centered modal that fires when a user tries to do something gated by KYC.
// Mirrors the InvitePromptSheet pattern (white card on dimmed backdrop, X below).
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import IconX from '@/components/icons/IconX.vue';
import { useAuthStore } from '@/stores/auth';
import { tierLabel } from '@/services/api/kyc';
import type { KycTier } from '@/types/domain';
import { useBackDismiss } from '@/composables/useBackDismiss';

interface Props {
  modelValue: boolean;
  /** Tier required to proceed. */
  required: KycTier;
  /** Plain-English summary of what they were trying to do. */
  action: string;
  /**
   * Visual tone. Both render the shared itta indigo system now -
   * 'client' paints cui-* tokens, 'tui' paints tui-* (same values).
   * Prop kept so callers stay untouched.
   */
  tone?: 'client' | 'tui';
}
const props = withDefaults(defineProps<Props>(), { tone: 'client' });
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const router = useRouter();
const auth = useAuthStore();

const currentTier = computed(() => auth.kyc?.tier ?? 0);

function close() {
  emit('update:modelValue', false);
}

useBackDismiss(() => props.modelValue, close);

function goVerify() {
  close();
  void router.push('/settings/verification');
}

const headline = computed(() => `Verify to ${props.action}`);
const body = computed(() => {
  if (props.required === 1) {
    return "We need to confirm it's really you first. A government ID and a quick selfie, about two minutes.";
  }
  return 'This needs a verified address. Confirm your address to get Pro Verified, about two minutes.';
});

// Tone → class/style map. Both branches paint the same itta system via
// their side's token namespace.
const c = computed(() =>
  props.tone === 'tui'
    ? {
        halo: 'absolute inset-0 rounded-full bg-tui-accent/10',
        glow: 'radial-gradient(circle, rgba(79, 70, 229, 0.25), transparent 65%)',
        shield: 'w-12 h-12 stroke-current text-tui-accent fill-none',
        eyebrow: 'text-xs leading-4 font-medium tracking-wider text-tui-accent-deep mb-1',
        headline: 'font-display text-2xl font-bold text-tui-ink leading-tight',
        body: 'text-sm text-tui-body mt-3 leading-relaxed',
        pill: 'mt-4 inline-flex items-center gap-2 bg-tui-panel rounded-full px-3 py-1.5',
        pillLabel: 'text-xs leading-4 font-medium text-tui-mute tracking-wider',
        pillValue: 'text-xs leading-4 font-semibold text-tui-ink',
        cta: 'mt-6 w-full bg-tui-accent text-white rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] hover:bg-tui-accent-deep',
      }
    : {
        halo: 'absolute inset-0 rounded-full bg-cui-accent/10',
        glow: 'radial-gradient(circle, rgba(79, 70, 229, 0.25), transparent 65%)',
        shield: 'w-12 h-12 stroke-current text-cui-accent fill-none',
        eyebrow: 'text-xs leading-4 font-medium tracking-wider text-cui-accent-deep mb-1',
        headline: 'font-display text-2xl font-bold text-cui-ink leading-tight',
        body: 'text-sm text-cui-body mt-3 leading-relaxed',
        pill: 'mt-4 inline-flex items-center gap-2 bg-cui-panel rounded-full px-3 py-1.5',
        pillLabel: 'text-xs leading-4 font-medium text-cui-mute tracking-wider',
        pillValue: 'text-xs leading-4 font-semibold text-cui-ink',
        cta: 'mt-6 w-full bg-cui-accent text-white rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] hover:bg-cui-accent-deep',
      },
);
</script>

<template>
  <Teleport v-if="props.modelValue" to="body">
    <div
      class="fixed inset-0 z-[85] bg-cui-ink/70 backdrop-blur-sm grid place-items-center px-6 kyc-veil"
      @click.self="close"
    >
      <div class="w-full max-w-xs flex flex-col items-center kyc-card">
        <div
          class="w-full bg-white rounded-[28px] overflow-hidden text-center px-6 pt-8 pb-7 shadow-lift"
        >
          <!-- Hero badge -->
          <div class="relative mx-auto w-28 h-28 mb-5">
            <div :class="c.halo" />
            <div class="absolute inset-3 rounded-full" :style="{ background: c.glow }" />
            <div class="absolute inset-0 grid place-items-center">
              <svg
                viewBox="0 0 24 24"
                :class="c.shield"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M9 12l2 2 4-4" />
                <path d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z" />
              </svg>
            </div>
          </div>

          <div :class="c.eyebrow">
            {{ tierLabel(props.required as KycTier).toUpperCase() }} VERIFICATION
          </div>
          <h2 :class="c.headline">
            {{ headline }}
          </h2>
          <p :class="c.body">{{ body }}</p>

          <div :class="c.pill">
            <span :class="c.pillLabel">YOU'RE AT</span>
            <span :class="c.pillValue">{{ tierLabel(currentTier) }}</span>
          </div>

          <button type="button" :class="c.cta" @click="goVerify">Verify now</button>
        </div>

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
.kyc-veil {
  animation: veil-fade 220ms ease-out;
}
.kyc-card {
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

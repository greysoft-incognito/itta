<script setup lang="ts">
// Centered prompt shown when the API refuses an action for a plan limit
// (`403` with `reason: 'plan_limit'`): says what the plan allows and offers the
// plans page. Same look as KycGateModal.
import { useRouter } from 'vue-router';
import IconX from '@/components/icons/IconX.vue';
import { useBackDismiss } from '@/composables/useBackDismiss';

interface Props {
  modelValue: boolean;
  /** The API's message, e.g. "Your plan allows up to 10 portfolio photos…". */
  message: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const router = useRouter();

function close() {
  emit('update:modelValue', false);
}

useBackDismiss(() => props.modelValue, close);

function goPlans() {
  close();
  void router.push('/settings/subscription');
}
</script>

<template>
  <Teleport v-if="props.modelValue" to="body">
    <div
      class="fixed inset-0 z-[85] bg-cui-ink/70 backdrop-blur-sm grid place-items-center px-6 plan-veil"
      @click.self="close"
    >
      <div class="w-full max-w-xs flex flex-col items-center plan-card">
        <div
          class="w-full bg-white rounded-[28px] overflow-hidden text-center px-6 pt-8 pb-7 shadow-lift"
        >
          <div class="mx-auto w-20 h-20 mb-5 rounded-full bg-cui-accent/10 grid place-items-center">
            <svg
              viewBox="0 0 24 24"
              class="w-10 h-10 stroke-current text-cui-accent fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
            </svg>
          </div>

          <div class="text-xs leading-4 font-medium tracking-wider text-cui-accent-deep mb-1">
            PLAN LIMIT
          </div>
          <h2 class="font-display text-2xl font-bold text-cui-ink leading-tight">
            Upgrade to do more
          </h2>
          <p class="text-sm text-cui-body mt-3 leading-relaxed">{{ props.message }}</p>

          <button
            type="button"
            class="mt-6 w-full bg-cui-accent text-white rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] hover:bg-cui-accent-deep"
            @click="goPlans"
          >
            See plans
          </button>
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
.plan-veil {
  animation: veil-fade 220ms ease-out;
}
.plan-card {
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

<script setup lang="ts">
// Centered prompt for a newer store build: "update" opens the store, "restart"
// installs an Android update that finished downloading. Same look as PlanLimitModal.
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import IconX from '@/components/icons/IconX.vue';
import { useAppUpdateStore } from '@/stores/app-update';

const updates = useAppUpdateStore();
const { prompt, busy } = storeToRefs(updates);

const copy = computed(() => {
  const version = prompt.value?.version ? ` (${prompt.value.version})` : '';

  if (prompt.value?.kind === 'restart') {
    return {
      title: 'Update ready',
      body: `The latest version of Itta${version} has downloaded. Restart to finish installing it.`,
      action: 'Restart now',
    };
  }

  return {
    title: 'A new version is out',
    body: `Update Itta${version} to get the latest fixes and features.`,
    action: 'Update',
  };
});
</script>

<template>
  <Teleport v-if="prompt" to="body">
    <div
      class="fixed inset-0 z-[90] bg-cui-ink/70 backdrop-blur-sm grid place-items-center px-6 update-veil"
      @click.self="updates.later()"
    >
      <div class="w-full max-w-xs flex flex-col items-center update-card">
        <div
          class="w-full bg-white rounded-[28px] overflow-hidden text-center px-6 pt-8 pb-7 shadow-lift"
        >
          <div class="mx-auto w-20 h-20 mb-5 rounded-full bg-cui-accent/10 grid place-items-center">
            <i class="ri-download-cloud-2-line text-4xl text-cui-accent" aria-hidden="true" />
          </div>

          <div class="text-xs leading-4 font-medium tracking-wider text-cui-accent-deep mb-1">
            APP UPDATE
          </div>
          <h2 class="font-display text-2xl font-bold text-cui-ink leading-tight">
            {{ copy.title }}
          </h2>
          <p class="text-sm text-cui-body mt-3 leading-relaxed">{{ copy.body }}</p>

          <button
            type="button"
            class="mt-6 w-full bg-cui-accent text-white rounded-full py-3 text-sm font-bold transition-transform active:scale-[0.99] hover:bg-cui-accent-deep disabled:opacity-60"
            :disabled="busy"
            @click="updates.accept()"
          >
            {{ copy.action }}
          </button>
          <button
            type="button"
            class="mt-2 w-full py-2 text-sm font-semibold text-cui-body hover:text-cui-ink"
            :disabled="busy"
            @click="updates.later()"
          >
            Later
          </button>
        </div>

        <button
          type="button"
          class="mt-5 w-11 h-11 rounded-full border-2 border-white/70 text-white grid place-items-center hover:bg-white/10 transition-colors"
          aria-label="Dismiss"
          @click="updates.later()"
        >
          <IconX :size="18" />
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.update-veil {
  animation: veil-fade 220ms ease-out;
}
.update-card {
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

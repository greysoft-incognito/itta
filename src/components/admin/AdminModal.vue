<script setup lang="ts">
// A centered desktop dialog for the admin dashboard. Closes on backdrop click or
// Escape; the parent owns the body (form fields + action buttons) via the slot.
import { onMounted, onUnmounted } from 'vue';

interface Props {
  modelValue: boolean;
  title: string;
  sub?: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

function close (): void {
  emit('update:modelValue', false);
}

function onKeydown (event: KeyboardEvent): void {
  if (event.key === 'Escape' && props.modelValue) {
    close();
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Teleport to="body">
    <Transition name="admin-modal">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-navy-1/40 backdrop-blur-sm p-4"
        @click.self="close"
      >
        <div class="w-full max-w-md bg-white rounded-card shadow-xl border border-line">
          <div class="flex items-start justify-between px-5 pt-4 pb-3 border-b border-line">
            <div>
              <h2 class="font-display text-lg font-extrabold text-navy-1">{{ title }}</h2>
              <p v-if="sub" class="text-xs text-ink-3 mt-0.5">{{ sub }}</p>
            </div>
            <button
              class="w-8 h-8 rounded-full bg-warm grid place-items-center text-ink-2"
              aria-label="Close"
              @click="close"
            >
              ✕
            </button>
          </div>
          <div class="px-5 py-4">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.admin-modal-enter-active,
.admin-modal-leave-active {
  transition: opacity 0.15s ease;
}
.admin-modal-enter-from,
.admin-modal-leave-to {
  opacity: 0;
}
</style>

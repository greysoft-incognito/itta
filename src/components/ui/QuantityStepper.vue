<script setup lang="ts">
const props = withDefaults(defineProps<{ modelValue: number; min?: number; max?: number }>(), {
  min: 1,
  max: 1000,
});
const emit = defineEmits<{ 'update:modelValue': [quantity: number] }>();

function step(by: number) {
  emit('update:modelValue', Math.min(props.max, Math.max(props.min, props.modelValue + by)));
}
</script>

<template>
  <div class="flex items-center gap-3">
    <button
      type="button"
      class="w-9 h-9 rounded-full bg-cui-panel text-cui-ink text-lg leading-none grid place-items-center disabled:opacity-40"
      aria-label="Decrease quantity"
      :disabled="modelValue <= min"
      @click="step(-1)"
    >
      −
    </button>
    <span class="min-w-6 text-center text-base font-bold text-cui-ink tabular-nums">
      {{ modelValue }}
    </span>
    <button
      type="button"
      class="w-9 h-9 rounded-full bg-cui-accent text-white text-lg leading-none grid place-items-center disabled:opacity-40"
      aria-label="Increase quantity"
      :disabled="modelValue >= max"
      @click="step(1)"
    >
      +
    </button>
  </div>
</template>

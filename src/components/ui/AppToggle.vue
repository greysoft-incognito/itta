<script setup lang="ts">
interface Props {
  modelValue: boolean;
  disabled?: boolean;
}
const props = withDefaults(defineProps<Props>(), { disabled: false });
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>();

function toggle() {
  if (props.disabled) return;
  emit('update:modelValue', !props.modelValue);
}
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :class="[
      'relative w-11 h-6 rounded-full transition-colors flex-shrink-0',
      modelValue ? 'bg-cui-accent' : 'bg-cui-line',
      disabled && 'opacity-50 pointer-events-none',
    ]"
    @click="toggle"
  >
    <span
      :class="[
        'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
        modelValue && 'translate-x-5',
      ]"
    />
  </button>
</template>

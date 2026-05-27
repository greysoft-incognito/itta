<script setup lang="ts">
interface Props {
  modelValue: string;
  type?: string;
  placeholder?: string;
  label?: string;
  hint?: string;
  error?: string;
  autocomplete?: string;
  required?: boolean;
  disabled?: boolean;
  inputmode?: 'text' | 'email' | 'numeric' | 'decimal' | 'tel' | 'search' | 'url';
}
const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  inputmode: 'text',
  required: false,
  disabled: false,
});
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
function onInput(e: Event) {
  emit('update:modelValue', (e.target as HTMLInputElement).value);
}
</script>

<template>
  <label class="block">
    <span v-if="label" class="block text-xs font-bold text-ink-2 mb-1.5">{{ label }}</span>
    <input
      :value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :inputmode="inputmode"
      :autocomplete="autocomplete"
      :required="required"
      :disabled="disabled"
      class="w-full h-12 px-4 bg-white border-[1.5px] border-line rounded-btn text-base text-ink-1 font-medium placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20 disabled:opacity-60 disabled:bg-warm"
      :class="error && 'border-coral focus:border-coral focus:ring-coral/20'"
      @input="onInput"
    />
    <span v-if="error" class="block mt-1 text-[11px] text-coral font-semibold">{{ error }}</span>
    <span v-else-if="hint" class="block mt-1 text-[11px] text-ink-3">{{ hint }}</span>
  </label>
</template>

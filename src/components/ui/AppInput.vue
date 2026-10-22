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
withDefaults(defineProps<Props>(), {
  type: 'text',
  placeholder: '',
  label: '',
  hint: '',
  error: '',
  autocomplete: '',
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
    <span v-if="label" class="block text-xs font-medium text-cui-body mb-1.5">{{ label }}</span>
    <input
      :value="modelValue"
      :type="type"
      :placeholder="placeholder || undefined"
      :inputmode="inputmode"
      :autocomplete="autocomplete || undefined"
      :required="required"
      :disabled="disabled"
      class="w-full h-12 px-4 bg-white border border-cui-line rounded-btn text-base text-cui-ink font-medium placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20 disabled:opacity-60 disabled:bg-cui-panel"
      :class="error && 'border-cui-err focus:border-cui-err focus:ring-cui-err/20'"
      @input="onInput"
    />
    <span v-if="error" class="block mt-1 text-xs font-medium text-cui-err">{{ error }}</span>
    <span v-else-if="hint" class="block mt-1 text-xs text-cui-mute">{{ hint }}</span>
  </label>
</template>

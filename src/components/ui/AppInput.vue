<script setup lang="ts">
import { computed, ref } from 'vue';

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

// Every password field gets a show/hide toggle, so users can check what
// they typed (especially on phones) without each page wiring its own.
const isPassword = computed(() => props.type === 'password');
const revealed = ref(false);
const inputType = computed(() => (isPassword.value && revealed.value ? 'text' : props.type));
</script>

<template>
  <label class="block">
    <span v-if="label" class="block text-xs font-medium text-cui-body mb-1.5">{{ label }}</span>
    <span class="relative block">
      <input
        :value="modelValue"
        :type="inputType"
        :placeholder="placeholder || undefined"
        :inputmode="inputmode"
        :autocomplete="autocomplete || undefined"
        :required="required"
        :disabled="disabled"
        class="w-full h-12 px-4 bg-white border border-cui-line rounded-btn text-base text-cui-ink font-medium placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20 disabled:opacity-60 disabled:bg-cui-panel"
        :class="[
          error && 'border-cui-err focus:border-cui-err focus:ring-cui-err/20',
          isPassword && 'pr-12',
        ]"
        @input="onInput"
      />
      <button
        v-if="isPassword"
        type="button"
        class="absolute right-0 top-0 h-12 w-12 grid place-items-center text-lg text-cui-mute hover:text-cui-ink focus:outline-none focus-visible:text-cui-accent disabled:opacity-60"
        :aria-label="revealed ? 'Hide password' : 'Show password'"
        :aria-pressed="revealed"
        :disabled="disabled"
        @click.prevent="revealed = !revealed"
      >
        <i :class="revealed ? 'ri-eye-off-line' : 'ri-eye-line'" aria-hidden="true" />
      </button>
    </span>
    <span v-if="error" class="block mt-1 text-xs font-medium text-cui-err">{{ error }}</span>
    <span v-else-if="hint" class="block mt-1 text-xs text-cui-mute">{{ hint }}</span>
  </label>
</template>

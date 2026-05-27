<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'gold' | 'ghost';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  type: 'button',
  disabled: false,
  loading: false,
  block: true,
});
defineEmits<{ click: [evt: MouseEvent] }>();
const variantClass: Record<NonNullable<Props['variant']>, string> = {
  primary: 'itta-btn-primary',
  gold: 'itta-btn-gold',
  ghost: 'itta-btn-ghost',
};
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="[
      'itta-btn',
      variantClass[props.variant],
      !block && 'w-auto px-6',
      (disabled || loading) && 'opacity-50 pointer-events-none',
    ]"
    @click="$emit('click', $event)"
  >
    <slot v-if="!loading" />
    <span
      v-else
      class="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
    />
  </button>
</template>

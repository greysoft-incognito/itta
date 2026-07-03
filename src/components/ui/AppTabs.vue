<script setup lang="ts" generic="K extends string">
export interface AppTab<TKey extends string = string> {
  key: TKey;
  label: string;
  /** Optional badge, number or short string shown in parentheses */
  badge?: number | string | null;
  /** Optional dot, small accent indicator for "new" state */
  dot?: boolean;
}

interface Props {
  modelValue: K;
  tabs: AppTab<K>[];
  /** Optional, defaults to the soft panel bg. Use 'transparent' for hero-style tabs. */
  variant?: 'warm' | 'transparent';
}
const props = withDefaults(defineProps<Props>(), { variant: 'warm' });
defineEmits<{ 'update:modelValue': [v: K] }>();

const navBg = props.variant === 'transparent' ? 'bg-transparent' : 'bg-cui-panel';
</script>

<template>
  <nav :class="['relative flex border-b border-cui-line', navBg]">
    <button
      v-for="t in tabs"
      :key="t.key"
      type="button"
      :class="[
        'relative flex-1 flex items-center justify-center gap-1 py-3 text-xs font-semibold capitalize transition-colors',
        modelValue === t.key ? 'text-cui-ink' : 'text-cui-mute hover:text-cui-body',
      ]"
      @click="$emit('update:modelValue', t.key)"
    >
      <span>{{ t.label }}</span>
      <span v-if="t.badge != null" class="text-xs font-medium text-cui-mute"
        >({{ t.badge }})</span
      >
      <span v-if="t.dot" class="w-1.5 h-1.5 rounded-full bg-cui-accent ml-0.5" />
      <!-- Active indicator: 2px accent bar that covers the nav's bottom border -->
      <span
        v-if="modelValue === t.key"
        class="absolute -bottom-px left-0 right-0 h-[2px] bg-cui-accent"
        aria-hidden="true"
      />
    </button>
  </nav>
</template>

<script setup lang="ts" generic="K extends string">
export interface AppTab<TKey extends string = string> {
  key: TKey;
  label: string;
  /** Optional badge, number or short string shown in parentheses */
  badge?: number | string | null;
  /** Optional dot, small coral indicator for "new" state */
  dot?: boolean;
}

interface Props {
  modelValue: K;
  tabs: AppTab<K>[];
  /** Optional, defaults to warm/line. Use 'transparent' for hero-style tabs. */
  variant?: 'warm' | 'transparent';
}
const props = withDefaults(defineProps<Props>(), { variant: 'warm' });
defineEmits<{ 'update:modelValue': [v: K] }>();

const navBg = props.variant === 'transparent' ? 'bg-transparent' : 'bg-warm';
</script>

<template>
  <nav :class="['relative flex border-b border-line', navBg]">
    <button
      v-for="t in tabs"
      :key="t.key"
      type="button"
      :class="[
        'relative flex-1 flex items-center justify-center gap-1 py-3 text-xs font-bold capitalize transition-colors',
        modelValue === t.key ? 'text-navy-1' : 'text-ink-3 hover:text-ink-2',
      ]"
      @click="$emit('update:modelValue', t.key)"
    >
      <span>{{ t.label }}</span>
      <span v-if="t.badge != null" class="text-[10px] font-semibold text-ink-3"
        >({{ t.badge }})</span
      >
      <span v-if="t.dot" class="w-1.5 h-1.5 rounded-full bg-coral ml-0.5" />
      <!-- Active indicator: 2px gold bar that covers the nav's bottom border -->
      <span
        v-if="modelValue === t.key"
        class="absolute -bottom-px left-0 right-0 h-[2px] bg-gold"
        aria-hidden="true"
      />
    </button>
  </nav>
</template>

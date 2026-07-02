<script setup lang="ts">
// Selectable option card for create/edit forms (visibility pickers, catalog
// pickers). Radio-like: the parent owns selection state and re-renders with
// `selected`. Title slot sits next to any inline badge; `sub` carries the
// one-line description.
interface Props {
  selected?: boolean;
}
withDefaults(defineProps<Props>(), { selected: false });
defineEmits<{ select: [] }>();
</script>

<template>
  <button
    type="button"
    :class="[
      'flex items-center justify-between px-4 py-3 rounded-card border text-left transition-colors',
      selected ? 'border-navy-1 bg-navy-1/[0.03]' : 'border-line/50 hover:bg-warm/40',
    ]"
    :aria-pressed="selected"
    @click="$emit('select')"
  >
    <div class="min-w-0">
      <div class="text-sm font-bold text-ink-1 flex items-center gap-1.5">
        <slot name="title" />
      </div>
      <div class="text-[12px] text-ink-3"><slot name="sub" /></div>
    </div>
    <svg
      v-if="selected"
      viewBox="0 0 24 24"
      class="w-4 h-4 stroke-teal fill-none shrink-0"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  </button>
</template>

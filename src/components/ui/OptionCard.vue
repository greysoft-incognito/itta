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
      selected ? 'border-cui-accent bg-cui-accent/5' : 'border-cui-line hover:bg-cui-panel',
    ]"
    :aria-pressed="selected"
    @click="$emit('select')"
  >
    <div class="min-w-0">
      <div class="text-sm font-bold text-cui-ink flex items-center gap-1.5">
        <slot name="title" />
      </div>
      <div class="text-xs text-cui-mute"><slot name="sub" /></div>
    </div>
    <svg
      v-if="selected"
      viewBox="0 0 24 24"
      class="w-4 h-4 stroke-cui-accent fill-none shrink-0"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  </button>
</template>

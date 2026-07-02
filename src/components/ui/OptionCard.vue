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
    <span v-if="selected" class="text-teal" aria-hidden="true">✓</span>
  </button>
</template>

<script setup lang="ts">
import TIcon from '@/components/tailor/icons/TIcon.vue';

// Selectable option row for tui forms (catalog choice, visibility, etc.).
// Indigo border + tint + check indicator when selected; hairline card
// otherwise. Title/sub via slots, mirroring the shared OptionCard's API.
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
      'w-full flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors',
      selected
        ? 'border-tui-accent bg-tui-accent/5'
        : 'border-tui-line bg-white hover:bg-tui-panel',
    ]"
    @click="$emit('select')"
  >
    <span class="min-w-0 flex-1">
      <span class="block text-sm leading-5 font-semibold text-tui-ink truncate">
        <slot name="title" />
      </span>
      <span class="tui-cap block mt-0.5"><slot name="sub" /></span>
    </span>
    <span
      :class="[
        'w-5 h-5 rounded-full grid place-items-center shrink-0 transition-colors',
        selected ? 'bg-tui-accent text-white' : 'border-2 border-tui-line',
      ]"
    >
      <TIcon v-if="selected" name="check" :size="12" :stroke-width="2.5" />
    </span>
  </button>
</template>

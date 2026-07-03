<script setup lang="ts">
import IconSearch from '@/components/icons/IconSearch.vue';

export interface HomeTab {
  key: string;
  label: string;
}

interface Props {
  tabs: HomeTab[];
  activeTab: string;
}
defineProps<Props>();
const emit = defineEmits<{
  (e: 'select-tab', key: string): void;
  (e: 'search'): void;
}>();
</script>

<template>
  <!-- Search composer + tab strip stacked inside ONE sticky container so they
       pin together and share a continuous bg-white surface (two stacked
       sticky elements would composite a faint seam where they meet). -->
  <div class="sticky top-0 z-40 bg-white">
    <div class="pt-2 pb-2">
      <!-- Search composer. Self-contained magnifier button on the right; the
           rest of the composer is a wide pill that taps through to /search. -->
      <div
        class="mx-5 border border-cui-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 cursor-pointer transition-colors hover:border-cui-accent"
        @click="emit('search')"
      >
        <span class="text-xs text-cui-mute flex-1 truncate"
          >Search tailors, designs, fabrics…</span
        >
        <span
          class="text-xs font-medium text-cui-accent-deep bg-cui-accent/10 px-2 py-0.5 rounded-md tracking-wide"
          >FASHION ID</span
        >
        <span
          class="w-8 h-8 rounded-[10px] bg-cui-accent text-white grid place-items-center shrink-0"
        >
          <IconSearch :size="14" />
        </span>
      </div>
    </div>

    <nav aria-label="Home sections">
      <div class="flex gap-5 px-5 pt-1 pb-1 overflow-x-auto no-scrollbar">
        <button
          v-for="t in tabs"
          :key="t.key"
          type="button"
          :class="[
            'shrink-0 whitespace-nowrap text-sm font-semibold transition-colors',
            activeTab === t.key ? 'text-cui-ink' : 'text-cui-mute hover:text-cui-body',
          ]"
          @click="emit('select-tab', t.key)"
        >
          {{ t.label }}
        </button>
      </div>
    </nav>
  </div>
</template>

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
        class="mx-5 border border-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 cursor-pointer transition-colors hover:border-gold"
        @click="emit('search')"
      >
        <span class="text-xs text-ink-3 flex-1 truncate"
          >Search creators, designs, fabrics…</span
        >
        <span
          class="text-[9px] font-bold text-gold bg-gold/15 px-2 py-0.5 rounded-md tracking-wider"
          >FASHION ID</span
        >
        <span
          class="w-8 h-8 rounded-[10px] bg-navy-1 text-white grid place-items-center shrink-0"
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
            activeTab === t.key ? 'text-ink-1' : 'text-ink-3 hover:text-ink-2',
          ]"
          @click="emit('select-tab', t.key)"
        >
          {{ t.label }}
        </button>
      </div>
    </nav>
  </div>
</template>

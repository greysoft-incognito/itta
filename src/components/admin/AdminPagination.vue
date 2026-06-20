<script setup lang="ts">
// Numbered pagination for admin tables. Pairs with usePagination (append: false)
// — bind v-model:page plus pageCount/total/pageSize.
import { computed } from 'vue';

const props = defineProps<{
  page: number;
  pageCount?: number;
  total?: number;
  pageSize?: number;
  disabled?: boolean;
}>();

const emit = defineEmits<{ (e: 'update:page', value: number): void }>();

const count = computed(() => Math.max(1, props.pageCount ?? 1));

// A windowed list of page numbers around the current page, with ellipsis gaps.
const pages = computed<(number | '…')[]>(() => {
  const n = count.value;
  const current = props.page;
  const out: (number | '…')[] = [];
  const window = 1;

  for (let p = 1; p <= n; p++) {
    const edge = p === 1 || p === n;
    const near = p >= current - window && p <= current + window;
    if (edge || near) {
      out.push(p);
    } else if (out[out.length - 1] !== '…') {
      out.push('…');
    }
  }
  return out;
});

const range = computed(() => {
  if (!props.total || !props.pageSize) return null;
  const from = (props.page - 1) * props.pageSize + 1;
  const to = Math.min(props.total, props.page * props.pageSize);
  return { from, to, total: props.total };
});

function go (p: number): void {
  if (props.disabled) return;
  const clamped = Math.min(Math.max(1, p), count.value);
  if (clamped !== props.page) emit('update:page', clamped);
}
</script>

<template>
  <div class="flex items-center justify-between gap-4 mt-4">
    <p v-if="range" class="text-xs text-ink-3">
      Showing <span class="font-semibold text-ink-2">{{ range.from }}–{{ range.to }}</span> of
      <span class="font-semibold text-ink-2">{{ range.total }}</span>
    </p>
    <span v-else />

    <nav v-if="count > 1" class="flex items-center gap-1">
      <button
        class="w-8 h-8 grid place-items-center rounded-lg text-ink-3 hover:bg-warm disabled:opacity-40 disabled:hover:bg-transparent"
        :disabled="disabled || page <= 1"
        aria-label="Previous page"
        @click="go(page - 1)"
      >
        <i class="ri-arrow-left-s-line text-lg" />
      </button>

      <template v-for="(p, i) in pages" :key="`${p}-${i}`">
        <span v-if="p === '…'" class="w-8 h-8 grid place-items-center text-ink-3 text-sm">…</span>
        <button
          v-else
          class="min-w-8 h-8 px-2 grid place-items-center rounded-lg text-sm font-semibold transition-colors"
          :class="p === page ? 'bg-navy-1 text-white' : 'text-ink-2 hover:bg-warm'"
          :disabled="disabled"
          @click="go(p)"
        >
          {{ p }}
        </button>
      </template>

      <button
        class="w-8 h-8 grid place-items-center rounded-lg text-ink-3 hover:bg-warm disabled:opacity-40 disabled:hover:bg-transparent"
        :disabled="disabled || page >= count"
        aria-label="Next page"
        @click="go(page + 1)"
      >
        <i class="ri-arrow-right-s-line text-lg" />
      </button>
    </nav>
  </div>
</template>

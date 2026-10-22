<script setup lang="ts">
// Searchable collection picker (v-model = collection slug | null). Searches the
// admin collection index as you type (title or slug, published or not), a page
// at a time with "Load more". Keyboard: ↑/↓ to move, Enter to pick, Esc to close.
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { usePagination, useRequest } from '@/services/alova';
import { adminApi, type AdminCollection } from '@/services/api/admin';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const PAGE_SIZE = 8;
const DEBOUNCE_MS = 300;

const props = defineProps<{ modelValue: string | null; placeholder?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>();

const ui = useUiStore();

const root = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);

const query = ref('');
// The query the list actually follows: `query`, settled for DEBOUNCE_MS.
const searchTerm = ref('');
const open = ref(false);
const changing = ref(false);
const highlighted = ref(-1);

// The selected collection's details (looked up from its slug when editing).
// `status` says what we know about a slug we couldn't resolve to a collection:
// `missing` (no collection has it) or `unknown` (the lookup failed).
type Selected = AdminCollection & { status?: 'missing' | 'unknown' };
const selected = ref<Selected | null>(null);

// ── Search ──

// Append mode: "Load more" bumps `page` and the next page accumulates onto
// `results`; a new `searchTerm` (watched) resets to page 1. Not fetched until
// the picker first opens.
const {
  data: results,
  page,
  isLastPage,
  fetching: searching,
  reload: loadFirstPage,
} = usePagination(
  (pageNumber, perPage) =>
    adminApi.collections({ q: searchTerm.value || undefined, page: pageNumber, perPage }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialData: { data: [], meta: { total: 0 } },
    initialPageSize: PAGE_SIZE,
    append: true,
    immediate: false,
    preloadNextPage: false,
    preloadPreviousPage: false,
    watchingStates: [searchTerm],
  },
).onError((event) => {
  toastUserError(ui, event.error, 'Collections could not be loaded.', 'admin:collection-picker');
});

const hasMore = computed(() => !isLastPage.value);
let loaded = false;

let debounceTimer: ReturnType<typeof setTimeout> | undefined;

watch(query, (value) => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    searchTerm.value = value.trim();
  }, DEBOUNCE_MS);
});

// Fresh results highlight their first row; a shorter list clamps the cursor.
watch(searchTerm, () => {
  highlighted.value = 0;
});

watch(results, (list) => {
  if (highlighted.value >= list.length) {
    highlighted.value = list.length ? 0 : -1;
  }
});

function loadMore(): void {
  if (!hasMore.value || searching.value) {
    return;
  }

  page.value += 1;
}

function openResults(): void {
  if (open.value) {
    return;
  }

  open.value = true;

  if (!loaded) {
    loaded = true;
    void loadFirstPage();
  }
}

function close(): void {
  open.value = false;
  highlighted.value = -1;
}

// ── Selection ──

const { send: lookup } = useRequest(
  (slug: string) => adminApi.collections({ q: slug, page: 1, perPage: 20 }),
  { immediate: false },
)
  .onSuccess((event) => {
    const [slug] = event.args;

    if (slug !== props.modelValue) {
      return;
    }

    const match = event.data.data.find((collection) => collection.slug === slug);

    // A slug that no longer matches anything still shows, so it can be changed.
    selected.value = match ?? { slug, title: slug, published: false, status: 'missing' };
  })
  .onError((event) => {
    const [slug] = event.args;

    // Still show the raw slug so the field is never stuck on "Loading…".
    if (slug === props.modelValue) {
      selected.value = { slug, title: slug, published: false, status: 'unknown' };
    }
  });

watch(
  () => props.modelValue,
  (slug) => {
    if (!slug) {
      selected.value = null;

      return;
    }

    if (selected.value?.slug !== slug) {
      void lookup(slug);
    }
  },
  { immediate: true },
);

function pick(collection: AdminCollection): void {
  selected.value = collection;
  emit('update:modelValue', collection.slug);
  changing.value = false;
  query.value = '';
  close();
}

function clear(): void {
  selected.value = null;
  emit('update:modelValue', null);
  startChange();
}

function startChange(): void {
  changing.value = true;
  void nextTick(() => {
    input.value?.focus();
  });
}

function cancelChange(): void {
  changing.value = false;
  query.value = '';
  close();
}

const showInput = computed(() => !props.modelValue || changing.value);

// ── Keyboard ──

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    openResults();

    if (highlighted.value < results.value.length - 1) {
      highlighted.value += 1;
    } else if (hasMore.value) {
      loadMore();
    }
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();

    if (highlighted.value > 0) {
      highlighted.value -= 1;
    }
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const collection = results.value[highlighted.value];

    if (open.value && collection) {
      pick(collection);
    }
  } else if (event.key === 'Escape') {
    if (open.value) {
      event.preventDefault();
      close();
    } else if (props.modelValue && changing.value) {
      cancelChange();
    }
  }
}

// ── Outside click ──

function onDocumentPointer(event: MouseEvent): void {
  if (root.value && !root.value.contains(event.target as Node)) {
    close();
  }
}

onMounted(() => document.addEventListener('mousedown', onDocumentPointer));
onUnmounted(() => {
  document.removeEventListener('mousedown', onDocumentPointer);
  clearTimeout(debounceTimer);
});
</script>

<template>
  <div ref="root" class="relative">
    <!-- Selected collection -->
    <div
      v-if="!showInput && selected"
      class="flex items-center gap-3 bg-white border border-line rounded-btn px-3 py-2"
    >
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span class="text-sm font-semibold text-ink-1 truncate">{{ selected.title }}</span>
          <span
            v-if="selected.status === 'missing'"
            class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-coral-light text-coral"
          >
            Not found
          </span>
          <span
            v-else-if="!selected.status && !selected.published"
            class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-line text-ink-3"
          >
            Unpublished
          </span>
        </div>
        <div class="text-[11px] font-mono text-ink-3 truncate">{{ selected.slug }}</div>
      </div>
      <button type="button" class="text-xs font-bold text-navy-1 px-2" @click="startChange">
        Change
      </button>
      <button type="button" class="text-xs font-bold text-coral px-2" @click="clear">Clear</button>
    </div>
    <div
      v-else-if="!showInput"
      class="bg-white border border-line rounded-btn px-3 py-2 text-sm text-ink-3"
    >
      Loading…
    </div>

    <!-- Search -->
    <div v-else class="flex items-center gap-2">
      <div class="relative flex-1">
        <i
          class="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none"
        />
        <input
          ref="input"
          v-model="query"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          :aria-expanded="open"
          :placeholder="placeholder ?? 'Search collections by title or slug…'"
          class="w-full bg-white border border-line rounded-btn pl-9 pr-3 py-2 text-sm"
          @focus="openResults"
          @input="openResults"
          @keydown="onKeydown"
        />
      </div>
      <button
        v-if="modelValue && changing"
        type="button"
        class="text-xs font-bold text-ink-3 px-2"
        @click="cancelChange"
      >
        Cancel
      </button>
    </div>

    <!-- Results -->
    <div
      v-if="showInput && open"
      class="absolute z-20 left-0 right-0 mt-1 bg-white border border-line rounded-card shadow-lg overflow-hidden"
    >
      <ul role="listbox" class="max-h-80 overflow-y-auto divide-y divide-line">
        <li
          v-for="(collection, index) in results"
          :key="collection.slug"
          role="option"
          :aria-selected="index === highlighted"
          :class="[
            'px-3 py-2 cursor-pointer flex items-center gap-2',
            index === highlighted ? 'bg-warm' : 'hover:bg-warm/60',
          ]"
          @mouseenter="highlighted = index"
          @mousedown.prevent="pick(collection)"
        >
          <div class="min-w-0 flex-1">
            <div class="text-sm font-semibold text-ink-1 truncate">{{ collection.title }}</div>
            <div class="text-[11px] font-mono text-ink-3 truncate">{{ collection.slug }}</div>
          </div>
          <span
            v-if="!collection.published"
            class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-line text-ink-3 shrink-0"
          >
            Unpublished
          </span>
        </li>
        <li v-if="!results.length" class="px-3 py-3 text-sm text-ink-3">
          {{ searching ? 'Searching…' : 'No collections match.' }}
        </li>
      </ul>
      <button
        v-if="hasMore"
        type="button"
        class="w-full text-xs font-bold text-navy-1 py-2 border-t border-line hover:bg-warm disabled:opacity-50"
        :disabled="searching"
        @mousedown.prevent="loadMore"
      >
        {{ searching ? 'Loading…' : 'Load more' }}
      </button>
    </div>
  </div>
</template>

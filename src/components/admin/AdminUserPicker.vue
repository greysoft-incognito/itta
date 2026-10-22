<script setup lang="ts">
// Searchable user picker (v-model = user id | null). Searches the admin user
// directory as you type (full name or email), a page at a time with "Load
// more". Keyboard: ↑/↓ to move, Enter to pick, Esc to close. Needs
// `users.manage` (the directory's permission).
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { usePagination, useRequest } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import AdminAvatar from '@/components/admin/AdminAvatar.vue';

const PAGE_SIZE = 8;
const DEBOUNCE_MS = 300;

/** What the picker shows for a user (a directory row or a looked-up detail). */
interface PickedUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  /** Set when the id couldn't be resolved: `unknown` = the lookup failed. */
  status?: 'unknown';
}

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

const selected = ref<PickedUser | null>(null);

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
    adminApi.users({ q: searchTerm.value || undefined, page: pageNumber, perPage }),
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
  toastUserError(ui, event.error, 'Users could not be loaded.', 'admin:user-picker');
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

// A value set from outside (e.g. a `?user=` link) is resolved by id.
const { send: lookup } = useRequest((id: string) => adminApi.user(id), { immediate: false })
  .onSuccess((event) => {
    const [id] = event.args;

    if (id !== props.modelValue) {
      return;
    }

    selected.value = {
      id: event.data.id,
      name: event.data.name,
      email: event.data.email,
      avatarUrl: event.data.avatarUrl,
    };
  })
  .onError((event) => {
    const [id] = event.args;

    // Still show the raw id so the field is never stuck on "Loading…".
    if (id === props.modelValue) {
      selected.value = { id, name: id, email: '', avatarUrl: null, status: 'unknown' };
    }
  });

watch(
  () => props.modelValue,
  (id) => {
    if (!id) {
      selected.value = null;

      return;
    }

    if (selected.value?.id !== id) {
      void lookup(id);
    }
  },
  { immediate: true },
);

function pick(user: PickedUser): void {
  selected.value = {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
  emit('update:modelValue', user.id);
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
    const user = results.value[highlighted.value];

    if (open.value && user) {
      pick(user);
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
    <!-- Selected user -->
    <div
      v-if="!showInput && selected"
      class="flex items-center gap-3 bg-white border border-line rounded-btn px-3 py-2"
    >
      <AdminAvatar :name="selected.name" :src="selected.avatarUrl" :size="32" />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span
            :class="[
              'text-sm font-semibold text-ink-1 truncate',
              selected.status && 'font-mono text-xs',
            ]"
          >
            {{ selected.name }}
          </span>
          <span
            v-if="selected.status === 'unknown'"
            class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-line text-ink-3"
          >
            Couldn't load
          </span>
        </div>
        <div v-if="selected.email" class="text-[11px] text-ink-3 truncate">
          {{ selected.email }}
        </div>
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
          :placeholder="placeholder ?? 'Search users by name or email…'"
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
          v-for="(user, index) in results"
          :key="user.id"
          role="option"
          :aria-selected="index === highlighted"
          :class="[
            'px-3 py-2 cursor-pointer flex items-center gap-3',
            index === highlighted ? 'bg-warm' : 'hover:bg-warm/60',
          ]"
          @mouseenter="highlighted = index"
          @mousedown.prevent="pick(user)"
        >
          <AdminAvatar :name="user.name" :src="user.avatarUrl" :size="28" />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-semibold text-ink-1 truncate">{{ user.name }}</div>
            <div class="text-[11px] text-ink-3 truncate">{{ user.email }}</div>
          </div>
        </li>
        <li v-if="!results.length" class="px-3 py-3 text-sm text-ink-3">
          {{ searching ? 'Searching…' : 'No users match.' }}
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

<script setup lang="ts">
// Global search-entry drawer. Slides in from the right (snaps in with no
// animation, eases out on close — per design call) over a `push-stage`
// wrapper that handles the underlying page shift. Surfaces:
//   - sticky top: back arrow + composer (camera placeholder for image
//     search) + a square submit button
//   - recent search history as chip pills, with a trash to clear all
//   - "Discover more" two-column grid of platform-relevant entry points
//
// Submitting routes to /search?q=… (the existing results page); the
// drawer closes itself before navigating so the results page is the
// surface the user lands on.
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import IconSearch from '@/components/icons/IconSearch.vue';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const { searchOpen } = storeToRefs(ui);
const router = useRouter();

// Recent searches. localStorage-backed; capped so the chip row doesn't
// grow without bound. Newest first; submitting a duplicate just promotes
// it to the front.
const STORAGE_KEY = 'itta.searchHistory.v1';
const MAX_HISTORY = 12;

const query = ref('');
const history = ref<string[]>([]);
const inputEl = ref<HTMLInputElement | null>(null);

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      history.value = parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_HISTORY);
    }
  } catch {
    /* corrupted storage entry, ignore */
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history.value));
  } catch {
    /* storage may be full or disabled; non-critical */
  }
}

onMounted(loadHistory);

function pushHistory(q: string) {
  const trimmed = q.trim();
  if (!trimmed) return;
  history.value = [trimmed, ...history.value.filter((x) => x !== trimmed)].slice(0, MAX_HISTORY);
  saveHistory();
}

function clearHistory() {
  history.value = [];
  saveHistory();
}

function submit() {
  const q = query.value.trim();
  if (!q) return;
  pushHistory(q);
  ui.closeSearch();
  void router.push(`/search?q=${encodeURIComponent(q)}`);
}

function pickHistory(q: string) {
  query.value = q;
  submit();
}

function pickDiscover(label: string) {
  query.value = label;
  submit();
}

function close() {
  ui.closeSearch();
}

// Curated entry points. Each one becomes the submitted query, so the
// labels are written as searches the user would actually type — not as
// taxonomy slugs. Counts are illustrative; once /search supports
// real-time totals these can flip to live numbers.
interface DiscoverTile {
  label: string;
  meta?: string;
  icon: 'tailors' | 'fabric' | 'agbada' | 'gown' | 'suit' | 'iro' | 'kaftan' | 'aso-oke' | 'accessory' | 'rental';
}
const DISCOVER: DiscoverTile[] = [
  { label: 'Tailors near you', meta: 'Find a sewing pro', icon: 'tailors' },
  { label: 'Aso-Oke fabrics', meta: '2k+ pieces', icon: 'aso-oke' },
  { label: 'Agbada', meta: 'Men, traditional', icon: 'agbada' },
  { label: 'Bridal gowns', meta: 'Designer picks', icon: 'gown' },
  { label: 'Senator suits', meta: 'Men, formal', icon: 'suit' },
  { label: 'Iro & Buba', meta: 'Women, traditional', icon: 'iro' },
  { label: 'Kaftan', meta: 'Smart-casual', icon: 'kaftan' },
  { label: 'Designer fabrics', meta: '1k+ pieces', icon: 'fabric' },
  { label: 'Accessories', meta: 'Bags, beads, gele', icon: 'accessory' },
  { label: 'Rentals', meta: 'Wear it once', icon: 'rental' },
];

// Soft pastel washes per tile so the grid reads varied at a glance —
// each pair (bg + fg) is keyed off the icon so labels remain stable.
const TILE_PALETTE: Record<DiscoverTile['icon'], { bg: string; fg: string }> = {
  tailors: { bg: '#FFF2D6', fg: '#8A6B1F' },
  fabric: { bg: '#E0EEFF', fg: '#1F4F8A' },
  agbada: { bg: '#FFE9D6', fg: '#A2521A' },
  gown: { bg: '#F8E1EE', fg: '#9B2D6B' },
  suit: { bg: '#E1E6F2', fg: '#2C3A5C' },
  iro: { bg: '#E6F3E6', fg: '#2F6B3A' },
  kaftan: { bg: '#FFF1EA', fg: '#A04F2A' },
  'aso-oke': { bg: '#F4E6FA', fg: '#5C2A82' },
  accessory: { bg: '#FFEFE0', fg: '#8A4A1F' },
  rental: { bg: '#E0F4F1', fg: '#1F6B5A' },
};

// Lock the underlying page from scrolling while the drawer is open —
// otherwise touch drags on a tall list bleed through to the page behind.
watch(searchOpen, (next) => {
  if (typeof document === 'undefined') return;
  document.documentElement.style.overflow = next ? 'hidden' : '';
});

// Autofocus the input when the drawer opens so the user can start typing
// immediately. nextTick because the element doesn't exist until v-if has
// inserted the panel.
watch(searchOpen, async (next) => {
  if (!next) return;
  await nextTick();
  inputEl.value?.focus();
  // Pre-select the last query (if any) so a user who reopened the panel
  // sees their previous term highlighted and can overwrite with a tap.
});

// Discover tiles use a small wrapping container that draws a thumbnail
// chip on the left + title/meta on the right, matching the screenshot.
function paletteFor(icon: DiscoverTile['icon']) {
  return TILE_PALETTE[icon];
}

const showHistory = computed(() => history.value.length > 0);
</script>

<template>
  <Transition name="search-drawer">
    <aside
      v-if="searchOpen"
      class="fixed inset-0 z-[90] bg-white flex flex-col"
      role="dialog"
      aria-label="Search"
    >
      <!-- Top bar. Back arrow on the left, search composer pill in the
           middle, square submit on the far right inside the pill — a
           single piece visually, the way the reference panel reads. -->
      <header
        class="px-4 pt-3 pb-2.5 flex items-center gap-2 shrink-0"
        style="padding-top: max(0.75rem, env(safe-area-inset-top))"
      >
        <button
          type="button"
          class="w-9 h-9 grid place-items-center text-ink-2 hover:text-navy-1 transition-colors shrink-0"
          aria-label="Back"
          @click="close"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <form
          class="flex-1 flex items-center gap-2 border border-line rounded-full pl-3.5 pr-1 py-1 focus-within:border-gold transition-colors"
          @submit.prevent="submit"
        >
          <!-- Camera placeholder. Image-search isn't wired yet; keeping
               the affordance preserves the reference layout and gives us
               a clear hook for the feature later. -->
          <span class="w-5 h-5 grid place-items-center text-ink-3 shrink-0" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              class="w-4 h-4"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </span>
          <span class="text-ink-3" aria-hidden="true">|</span>
          <input
            ref="inputEl"
            v-model="query"
            type="search"
            placeholder="Search tailors, fabrics, designs…"
            class="flex-1 min-w-0 bg-transparent text-sm text-ink-1 placeholder:text-ink-3 focus:outline-none py-1.5"
            enterkeyhint="search"
            autocomplete="off"
          />
          <button
            type="submit"
            class="w-9 h-9 rounded-full bg-navy-1 text-white grid place-items-center shrink-0 transition-opacity disabled:opacity-50"
            aria-label="Search"
            :disabled="!query.trim()"
          >
            <IconSearch :size="14" />
          </button>
        </form>
      </header>

      <!-- Body. Scroll-y; the input above stays put. -->
      <div class="flex-1 min-h-0 overflow-y-auto pb-6">
        <!-- Search history. Whole block hides when empty so a fresh user
             doesn't see a hollow section title. -->
        <section v-if="showHistory" class="px-5 pt-4">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold text-ink-1">Search history</h2>
            <button
              type="button"
              class="w-7 h-7 grid place-items-center text-ink-3 hover:text-coral transition-colors"
              aria-label="Clear search history"
              @click="clearHistory"
            >
              <svg
                viewBox="0 0 24 24"
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-2 14a2 2 0 01-2 2H9a2 2 0 01-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
          </div>
          <div class="flex flex-wrap gap-2 mt-3">
            <button
              v-for="term in history"
              :key="term"
              type="button"
              class="text-[12px] text-ink-1 bg-[#eef0f3] hover:bg-[#e4e7ec] rounded-full px-3 py-1.5 transition-colors"
              @click="pickHistory(term)"
            >
              {{ term }}
            </button>
          </div>
        </section>

        <!-- Discover more. Two-column grid of platform-relevant entry
             points; tapping any tile submits its label as the search. -->
        <section class="px-5 pt-6">
          <h2 class="text-sm font-bold text-ink-1">Discover more</h2>
          <div class="grid grid-cols-2 gap-2.5 mt-3">
            <button
              v-for="tile in DISCOVER"
              :key="tile.label"
              type="button"
              class="flex items-center gap-3 bg-[#eef0f3] hover:bg-[#e4e7ec] rounded-2xl p-2.5 text-left transition-colors"
              @click="pickDiscover(tile.label)"
            >
              <span
                class="w-12 h-12 rounded-xl grid place-items-center shrink-0"
                :style="{ background: paletteFor(tile.icon).bg }"
              >
                <span
                  class="text-[11px] font-bold tracking-wider"
                  :style="{ color: paletteFor(tile.icon).fg }"
                  >{{ tile.label.slice(0, 2).toUpperCase() }}</span
                >
              </span>
              <span class="min-w-0 flex-1">
                <span class="block text-[13px] font-bold text-ink-1 leading-tight truncate">{{
                  tile.label
                }}</span>
                <span
                  v-if="tile.meta"
                  class="block text-[11px] font-normal text-ink-3 mt-0.5 truncate"
                  >{{ tile.meta }}</span
                >
              </span>
            </button>
          </div>
        </section>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
/* Open snaps in (no transition on enter); close slides out using the
   same curve as NotificationsDrawer so the two panels feel like the
   same component family. */
.search-drawer-enter-active {
  transition: none;
}
.search-drawer-leave-active {
  transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.search-drawer-leave-to {
  transform: translateX(100%);
}
</style>

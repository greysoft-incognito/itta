<script setup>
// Admin dashboard, all registrations with search, type/batch filters,
// totals, per-session counts, and CSV export. Reads once on mount via
// fetchRegistrations() (admin-only per Firestore rules).
import { computed, onMounted, ref } from 'vue';
import {
  ATTENDANCE_MODES,
  ATTENDEE_TYPES,
  SESSION_BATCHES,
  HEARD_SOURCES,
  labelFor,
} from '@/data/event.js';
import { fetchRegistrations, adminSignOut } from '@/firebase.js';
import { formatTimestamp, formatTimestampISO } from '@/utils/format.js';
import { toCSV, downloadCSV } from '@/utils/csv.js';
import AppLogo from '@/components/AppLogo.vue';

const props = defineProps({
  email: { type: String, default: '' },
});

const rows = ref([]);
const loading = ref(true);
const loadError = ref('');

const search = ref('');
const typeFilter = ref(''); // '' = all
const batchFilter = ref(''); // '' = all
const attendanceFilter = ref(''); // '' = all (in-person / virtual)

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    rows.value = await fetchRegistrations();
  } catch (e) {
    loadError.value =
      'Couldn’t load registrations. Check your Firestore rules allow admin reads (see SETUP.md §4).';
    // eslint-disable-next-line no-console
    console.error(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

// Per-batch counts across ALL rows (unaffected by filters, a true tally).
const batchCounts = computed(() => {
  const map = Object.fromEntries(SESSION_BATCHES.map((b) => [b.value, 0]));
  for (const r of rows.value) {
    if (r.sessionBatch in map) map[r.sessionBatch] += 1;
  }
  return map;
});

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return rows.value.filter((r) => {
    if (typeFilter.value && r.attendeeType !== typeFilter.value) return false;
    if (batchFilter.value && r.sessionBatch !== batchFilter.value) return false;
    if (attendanceFilter.value && r.attendanceMode !== attendanceFilter.value) return false;
    if (q) {
      const hay = [r.fullName, r.email, r.phone, r.business, r.city]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const hasActiveFilters = computed(
  () =>
    !!(
      search.value.trim() ||
      typeFilter.value ||
      batchFilter.value ||
      attendanceFilter.value
    ),
);

function clearFilters() {
  search.value = '';
  typeFilter.value = '';
  batchFilter.value = '';
  attendanceFilter.value = '';
}

function exportCSV() {
  const headers = [
    'Name',
    'Email',
    'Phone',
    'Attendance',
    'Attendee type',
    'Business / brand',
    'City',
    'Session batch',
    'Heard about us',
    'Registered at',
  ];
  const data = filtered.value.map((r) => [
    r.fullName,
    r.email,
    r.phone,
    labelFor(ATTENDANCE_MODES, r.attendanceMode),
    labelFor(ATTENDEE_TYPES, r.attendeeType),
    r.business,
    r.city,
    labelFor(SESSION_BATCHES, r.sessionBatch),
    r.heardSource ? labelFor(HEARD_SOURCES, r.heardSource) : '',
    formatTimestampISO(r.createdAt),
  ]);
  const stamp = new Date().toISOString().slice(0, 10);
  downloadCSV(`itta-registrations-${stamp}.csv`, toCSV(headers, data));
}

// Split a full name into first + second (everything after the first token).
function splitName(full) {
  const parts = String(full || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts.shift() || '';
  return { first, second: parts.join(' ') };
}

// Compact export: just first name, second name, and email.
function exportNamesCSV() {
  const headers = ['First name', 'Second name', 'Email'];
  const data = filtered.value.map((r) => {
    const n = splitName(r.fullName);
    return [n.first, n.second, r.email];
  });
  const stamp = new Date().toISOString().slice(0, 10);
  downloadCSV(`itta-names-${stamp}.csv`, toCSV(headers, data));
}

function typeLabel(v) {
  return labelFor(ATTENDEE_TYPES, v);
}
function batchLabel(v) {
  return labelFor(SESSION_BATCHES, v);
}
function attendanceLabel(v) {
  return labelFor(ATTENDANCE_MODES, v);
}
</script>

<template>
  <div class="min-h-screen bg-surface">
    <!-- Top bar -->
    <header class="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <div class="flex min-w-0 items-center gap-3">
          <AppLogo :height="28" />
          <span class="t-cap hidden sm:inline">Registrations</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="t-cap hidden truncate sm:inline">{{ props.email }}</span>
          <button class="btn btn-secondary btn-sm" @click="adminSignOut()">
            Sign out
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-5 py-8">
      <!-- Stat tiles -->
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div class="card p-4">
          <p class="t-cap">Total registered</p>
          <p class="t-metric mt-1">{{ rows.length }}</p>
        </div>
        <div
          v-for="b in SESSION_BATCHES"
          :key="b.value"
          class="card p-4"
        >
          <p class="t-cap truncate">{{ b.label }}</p>
          <p class="t-metric mt-1 !text-accent">{{ batchCounts[b.value] }}</p>
        </div>
      </div>

      <!-- Toolbar: search on top, filters in a compact grid, actions below. -->
      <div class="mt-6 space-y-3">
        <div class="field">
          <svg class="h-4 w-4 shrink-0 text-mute" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4-4" stroke-linecap="round" />
          </svg>
          <input
            v-model="search"
            type="search"
            placeholder="Search name, email, phone, brand, city…"
            aria-label="Search registrations"
          />
        </div>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div class="field">
            <select v-model="typeFilter" aria-label="Filter by attendee type">
              <option value="">All types</option>
              <option v-for="t in ATTENDEE_TYPES" :key="t.value" :value="t.value">
                {{ t.label }}
              </option>
            </select>
          </div>
          <div class="field">
            <select v-model="batchFilter" aria-label="Filter by session batch">
              <option value="">All sessions</option>
              <option v-for="b in SESSION_BATCHES" :key="b.value" :value="b.value">
                {{ b.label }}
              </option>
            </select>
          </div>
          <div class="field col-span-2 sm:col-span-1">
            <select v-model="attendanceFilter" aria-label="Filter by attendance">
              <option value="">All attendance</option>
              <option v-for="m in ATTENDANCE_MODES" :key="m.value" :value="m.value">
                {{ m.label }}
              </option>
            </select>
          </div>
        </div>

        <div class="flex gap-2">
          <button
            class="btn btn-primary btn-md flex-1 sm:flex-none"
            :disabled="!filtered.length"
            @click="exportCSV"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
              aria-hidden="true">
              <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
            </svg>
            Export all
          </button>
          <button
            class="btn btn-secondary btn-md flex-1 sm:flex-none"
            :disabled="!filtered.length"
            @click="exportNamesCSV"
            title="Export first name, second name and email only"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
              aria-hidden="true">
              <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
            </svg>
            Names + emails
          </button>
        </div>
      </div>

      <!-- Result meta -->
      <div class="mt-4 flex items-center justify-between">
        <p class="t-cap">
          Showing <span class="font-semibold text-body">{{ filtered.length }}</span>
          of {{ rows.length }}
        </p>
        <button
          v-if="hasActiveFilters"
          class="btn btn-ghost btn-sm"
          @click="clearFilters"
        >
          Clear filters
        </button>
      </div>

      <!-- Table / states -->
      <div class="mt-3 overflow-hidden rounded-card border border-line bg-white">
        <!-- Loading -->
        <div v-if="loading" class="p-10 text-center">
          <span class="spin mx-auto text-accent"></span>
          <p class="t-body mt-3">Loading registrations…</p>
        </div>

        <!-- Load error -->
        <div v-else-if="loadError" class="p-10 text-center">
          <p class="t-body text-err">{{ loadError }}</p>
          <button class="btn btn-secondary btn-md mt-4" @click="load">Retry</button>
        </div>

        <!-- Empty (no rows at all) -->
        <div v-else-if="!rows.length" class="p-12 text-center">
          <h3 class="t-h2">No registrations yet</h3>
          <p class="t-body mx-auto mt-2 max-w-sm">
            When people sign up on the landing page, they’ll appear here.
          </p>
        </div>

        <!-- Empty (filtered) -->
        <div v-else-if="!filtered.length" class="p-12 text-center">
          <h3 class="t-h2">No matches</h3>
          <p class="t-body mx-auto mt-2 max-w-sm">
            No registrations match your search or filters.
          </p>
          <button class="btn btn-secondary btn-md mt-4" @click="clearFilters">
            Clear filters
          </button>
        </div>

        <!-- Data -->
        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[940px] border-collapse text-left">
            <thead>
              <tr class="border-b border-line bg-surface">
                <th class="th">Name</th>
                <th class="th">Contact</th>
                <th class="th">Attend</th>
                <th class="th">Type</th>
                <th class="th">Business</th>
                <th class="th">City</th>
                <th class="th">Session</th>
                <th class="th">Source</th>
                <th class="th">Registered</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="r in filtered"
                :key="r.id"
                class="border-b border-line last:border-0 transition-colors hover:bg-surface"
              >
                <td class="td font-semibold text-ink">{{ r.fullName }}</td>
                <td class="td">
                  <div class="text-ink">{{ r.email }}</div>
                  <div class="t-cap">{{ r.phone }}</div>
                </td>
                <td class="td whitespace-nowrap">
                  <span
                    class="chip"
                    :class="r.attendanceMode === 'virtual' ? 'chip-neutral' : 'chip-accent'"
                  >
                    {{ attendanceLabel(r.attendanceMode) }}
                  </span>
                </td>
                <td class="td">
                  <span class="chip chip-accent">{{ typeLabel(r.attendeeType) }}</span>
                </td>
                <td class="td">{{ r.business || '-' }}</td>
                <td class="td">{{ r.city }}</td>
                <td class="td whitespace-nowrap">{{ batchLabel(r.sessionBatch) }}</td>
                <td class="td">
                  {{ r.heardSource ? labelFor(HEARD_SOURCES, r.heardSource) : '-' }}
                </td>
                <td class="td whitespace-nowrap text-mute">
                  {{ formatTimestamp(r.createdAt) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.th {
  padding: 12px 16px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--mute);
  white-space: nowrap;
}
.td {
  padding: 14px 16px;
  font-size: 14px;
  line-height: 20px;
  color: var(--body);
  vertical-align: top;
}
</style>

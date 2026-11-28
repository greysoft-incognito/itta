<script setup lang="ts">
// Measurement edit, flat list grouped by body region (Torso · Arms ·
// Legs · Head). Tap any zone row to open the ZoneSheet for input.
// Replaces the previous lifted mannequin-stage design, same store +
// same sheet, just a calmer layout that scales to the full 26-zone set.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import ZoneSheet from '@/components/domain/ZoneSheet.vue';
import ConnectShopSheet from '@/components/domain/ConnectShopSheet.vue';
import { ScanEntryButton } from '@/measurement-scan';
import { useMeasurementsStore } from '@/stores/measurements';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import { ZONES, ZONES_BY_GROUP, formatLength } from '@/data/measurement-zones';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import type { MeasurementZone } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const store = useMeasurementsStore();
const ui = useUiStore();

const profileId = computed(() => route.params.id as string);
const profile = computed(() => store.byId(profileId.value));

const sheetOpen = ref(false);
const activeZone = ref<MeasurementZone | null>(null);
// Tab state for the body-region nav. Defaults to the first group so
// the surface lands on a meaningful slice instead of the full 26-zone
// list. User can scroll the tab strip to jump between regions.
const activeGroup = ref<string>(ZONES_BY_GROUP[0]?.group ?? '');
const activeSection = computed(
  () => ZONES_BY_GROUP.find((s) => s.group === activeGroup.value) ?? ZONES_BY_GROUP[0],
);
// Info-bottom-sheet for the longer "how this works" copy. Header
// shows a short blurb and an `i` button; tapping opens the sheet.
const infoOpen = ref(false);
// Connect a shop sheet, opened with this profile pinned (FRONTEND_TODO F.1).
const showConnect = ref(false);

const measured = computed(() => profile.value?.values ?? {});
const unit = computed(() => profile.value?.unitPreference ?? 'cm');
// Per-zone "estimated by photo scan" badge state. Lives in the
// measurements store as a transient map; cleared automatically when
// the user opens that zone and saves a value via the existing
// `store.setZone` action.
const estimatedFor = computed(() => store.estimatedFor(profileId.value));
const totalZones = ZONES.length;
const completedCount = computed(
  () => Object.values(measured.value).filter((v) => v != null).length,
);
const progressPct = computed(() => Math.round((completedCount.value / totalZones) * 100));
const allDone = computed(() => completedCount.value >= totalZones);

onMounted(async () => {
  await store.load();
});

function openZone(zone: MeasurementZone) {
  activeZone.value = zone;
  sheetOpen.value = true;
}

async function saveZone(cm: number) {
  if (!profile.value || !activeZone.value) return;
  const z = activeZone.value;
  try {
    const updated = await store.setZone(profile.value.id, z, cm);
    if (!updated) {
      // The API responded but didn't echo an updated profile. Surface
      // it so we can spot a backend shape change instead of silently
      // leaving stale values on screen.
      ui.toast('Saved on server but the response was empty. Refresh to confirm.', 'warning');
    } else {
      ui.toast(estimatedFor.value(z) ? 'Updated' : 'Saved', 'success');
    }
    sheetOpen.value = false;
    // Auto-advance to the next unmeasured zone in the list so the user
    // keeps moving without scrolling back to find what's empty.
    const next = ZONES.find((zone) => zone.zone !== z && measured.value[zone.zone] == null);
    activeZone.value = next?.zone ?? null;
  } catch (err) {
    // The raw status/shape stays in the console for us; the user reads
    // plain copy (422 field text still survives the standard's filter).
    console.error('[measurements] setZone failed', { zone: z, cm, err });
    toastUserError(ui, err, 'Could not save that value.', 'measurements:set-zone');
  }
}

// User vouched for an untouched estimate, the value is already on the
// server, so this only clears the verify badge (locally now; also
// server-side once the confirm endpoint ships, BACKEND_TODO §8.n).
function confirmZoneValue() {
  if (!profile.value || !activeZone.value) return;
  store.confirmZone(profile.value.id, activeZone.value);
  ui.toast('Confirmed', 'success');
  sheetOpen.value = false;
  // Advance to the next zone still awaiting attention (unverified or
  // empty), keeping the verify sweep moving.
  const est = estimatedFor.value;
  const next = ZONES.find(
    (zone) =>
      zone.zone !== activeZone.value &&
      (est(zone.zone) != null || measured.value[zone.zone] == null),
  );
  activeZone.value = next?.zone ?? null;
}

async function removeZoneValue() {
  if (!profile.value || !activeZone.value) return;
  const z = activeZone.value;
  try {
    await store.removeZone(profile.value.id, z);
    ui.toast('Measurement removed', 'success');
    sheetOpen.value = false;
    activeZone.value = null;
  } catch (err) {
    console.error('[measurements] removeZone failed', { zone: z, err });
    toastUserError(ui, err, 'Could not remove that value.', 'measurements:remove-zone');
  }
}

async function toggleUnit() {
  if (!profile.value) return;
  // Storage is always cm; switching unit just changes how values
  // display + are entered.
  await store.setUnit(profile.value.id, unit.value === 'cm' ? 'in' : 'cm');
}

function done() {
  void router.push('/client/profile/measurements');
}
</script>

<template>
  <TopBar :title="profile?.label ?? 'Measurements'" back-fallback="/client/profile/measurements">
    <template v-if="profile" #action>
      <!-- Unit + swap icon, no description. Matches the same control
           on the scan flow's height card: tappable unit label with a
           bidirectional arrow glyph; aligned compactly so the page
           title doesn't get pushed off-centre. -->
      <button
        type="button"
        class="inline-flex items-center gap-1.5 text-cui-body hover:text-cui-ink transition-colors leading-none"
        :aria-label="`Switch to ${unit === 'cm' ? 'inches' : 'centimetres'}`"
        @click="toggleUnit"
      >
        <span class="text-xs font-bold uppercase tracking-wider leading-none">{{ unit }}</span>
        <svg
          viewBox="0 0 24 24"
          class="w-3.5 h-3.5 fill-none stroke-current block"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="17 3 21 7 17 11" />
          <path d="M3 7h18" />
          <polyline points="7 13 3 17 7 21" />
          <path d="M21 17H3" />
        </svg>
      </button>
    </template>
  </TopBar>

  <!-- Profile header. No banner, no gradient, just the count + thin
       progress bar sitting on the same white surface as the list. -->
  <section v-if="profile" class="bg-white px-5 pt-3 pb-4">
    <div class="flex items-baseline justify-between gap-3 mb-2">
      <div class="text-sm text-cui-body">
        <span class="font-bold text-cui-ink tabular-nums">{{ completedCount }}</span>
        <span class="text-cui-mute"> of </span>
        <span class="tabular-nums">{{ totalZones }}</span>
        <span class="text-cui-mute"> measured</span>
      </div>
      <div class="text-xs font-semibold text-cui-body tabular-nums">{{ progressPct }}%</div>
    </div>
    <div class="h-1 bg-cui-line rounded-full overflow-hidden">
      <div
        class="h-full transition-[width] duration-500"
        :class="allDone ? 'bg-cui-ok' : 'bg-cui-accent'"
        :style="{ width: `${progressPct}%` }"
      />
    </div>
    <!-- Short blurb + info button. Full how-it-works copy lives in the
         tooltip sheet behind the `i`, so the header doesn't waste
         vertical space on text the user has already seen. -->
    <div class="flex items-center gap-2 mt-2">
      <p class="text-xs text-cui-mute leading-snug flex-1">
        Tap any zone to enter a value · saves as you go.
      </p>
      <button
        type="button"
        class="w-6 h-6 rounded-full bg-cui-panel hover:bg-cui-line/60 grid place-items-center text-cui-body transition-colors shrink-0"
        aria-label="About measurements"
        @click="infoOpen = true"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-3.5 h-3.5 fill-none stroke-current"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="11" x2="12" y2="16" />
          <circle cx="12" cy="8" r="0.5" fill="currentColor" />
        </svg>
      </button>
    </div>
    <!-- Optional secondary CTA. Manual entry stays the default; the
         scan button is a shortcut that pre-fills values for the user
         to verify. -->
    <ScanEntryButton :profile-id="profileId" />
    <!-- Share this profile with a partner shop (FRONTEND_TODO F.1). Opens the
         Connect a shop sheet with this profile pinned. -->
    <button
      type="button"
      class="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 rounded-btn border border-cui-line text-sm font-semibold text-cui-ink hover:bg-cui-panel transition-colors"
      @click="showConnect = true"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 fill-none stroke-cui-accent"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M10 13a5 5 0 007.07 0l3-3a5 5 0 00-7.07-7.07l-1.5 1.5" />
        <path d="M14 11a5 5 0 00-7.07 0l-3 3a5 5 0 007.07 7.07l1.5-1.5" />
      </svg>
      Share this profile with a shop
    </button>
  </section>

  <!-- Body-region tabs. Replaces the four stacked sections so the page
       isn't one long scroll; each tab swaps in only that region's
       zones. Tab strip is horizontally scrollable so it fits all
       region labels at any text size. -->
  <nav
    v-if="profile"
    class="sticky top-0 z-10 bg-white border-b border-cui-line px-3 flex gap-1.5 overflow-x-auto no-scrollbar"
    aria-label="Body region"
  >
    <button
      v-for="section in ZONES_BY_GROUP"
      :key="section.group"
      type="button"
      :class="[
        'shrink-0 px-3 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors',
        activeGroup === section.group
          ? 'border-cui-accent text-cui-accent'
          : 'border-transparent text-cui-mute hover:text-cui-body',
      ]"
      @click="activeGroup = section.group"
    >
      {{ section.label }}
      <span class="text-[10px] leading-4 text-cui-mute font-normal ml-1 tabular-nums">
        {{ section.zones.filter((z) => measured[z.zone] != null).length }}/{{
          section.zones.length
        }}
      </span>
    </button>
  </nav>

  <!-- Zones for the active region only. Each row taps to open the
       ZoneSheet for input. -->
  <template v-if="profile && activeSection">
    <section class="bg-white">
      <button
        v-for="z in activeSection.zones"
        :key="z.zone"
        type="button"
        :class="[
          'w-full flex items-center gap-3 px-5 py-3 border-b border-cui-line/60 transition-colors text-left',
          activeZone === z.zone ? 'bg-cui-panel' : 'hover:bg-cui-panel/60',
        ]"
        @click="openZone(z.zone)"
      >
        <!-- Status dot. Ok = measured, accent = active, line = empty. -->
        <span
          :class="[
            'w-2 h-2 rounded-full shrink-0',
            measured[z.zone] != null
              ? 'bg-cui-ok'
              : activeZone === z.zone
                ? 'bg-cui-accent'
                : 'bg-cui-line',
          ]"
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-cui-ink truncate">{{ z.label }}</span>
            <!-- "Estimated" chip lives in the title row so it's near
                 the field name, not competing with the value. Warn
                 tone = low confidence (verify before use), accent
                 soft = high confidence. Disappears once the user
                 saves this zone manually. -->
            <span
              v-if="estimatedFor(z.zone) === 'low'"
              class="shrink-0 text-[10px] leading-4 font-medium text-cui-warn bg-cui-warn/10 px-1.5 py-0.5 rounded tracking-wide uppercase"
              >Verify</span
            >
            <span
              v-else-if="estimatedFor(z.zone) === 'high'"
              class="shrink-0 text-[10px] leading-4 font-medium text-cui-accent-deep bg-cui-accent/10 px-1.5 py-0.5 rounded tracking-wide uppercase"
              >Estimated</span
            >
          </div>
          <div class="text-xs text-cui-mute truncate mt-0.5">{{ z.sub }}</div>
        </div>
        <div class="shrink-0 text-right">
          <div v-if="measured[z.zone] != null" class="text-sm font-bold text-cui-ink tabular-nums">
            {{ formatLength(measured[z.zone] as number, unit) }}
          </div>
          <div v-else class="text-xs font-semibold text-cui-accent">Add</div>
        </div>
        <IconChevronRight :size="14" class="text-cui-mute shrink-0" />
      </button>
    </section>
  </template>

  <!-- Bottom spacer so the action bar doesn't clip the last row. -->
  <div v-if="profile" class="h-24" />

  <!-- Action bar, always present once the profile loads. Each zone
       saves on its own from the bottom sheet, so this isn't a "save the
       whole profile" button, it exits back to the profile list. Label
       tracks progress so the user knows how much they have left, and
       reads celebratory once every zone is in. Teleported
       (`:inline="false"`) so position:fixed pins it to the viewport
       bottom regardless of transformed ancestors, it must never scroll
       with the page. The scan modal (z-[100]) still covers it (bar is
       z-50). -->
  <BottomActionBar
    v-if="profile"
    :inline="false"
    :variant="allDone ? 'gold' : 'primary'"
    :label="
      completedCount === 0
        ? 'Finish later'
        : allDone
          ? 'All measured · finish'
          : `Finish (${completedCount}/${totalZones} measured)`
    "
    @click="done"
  />

  <ZoneSheet
    v-model="sheetOpen"
    :zone="activeZone"
    :unit="unit"
    :current-cm="activeZone ? (measured[activeZone] as number | undefined) : undefined"
    :estimated="activeZone ? (estimatedFor(activeZone) ?? null) : null"
    @save="saveZone"
    @confirm="confirmZoneValue"
    @remove="removeZoneValue"
  />

  <!-- Info bottom sheet. Holds the longer "how this works" copy that
       used to live inline under the progress bar. Surfaces only when
       the user explicitly taps the `i` button. -->
  <AppBottomSheet v-model="infoOpen" title="About measurements">
    <div class="grid gap-3 text-sm text-cui-body leading-relaxed pb-1">
      <p>
        Tap any zone to enter or update it. Values are stored in
        <strong class="text-cui-ink">cm</strong> and convert automatically when you switch units in
        the header.
      </p>
      <p>
        Use the body-region tabs above the list to jump between Torso, Arms, Legs, and Head. Each
        tab shows how many of its zones you've measured.
      </p>
      <p>
        Short on time? Tap <strong class="text-cui-ink">Estimate from a photo</strong>
        to pre-fill the form from a full-body shot. You verify every value before tailors see it.
      </p>
    </div>
  </AppBottomSheet>

  <ConnectShopSheet
    v-model="showConnect"
    :profile-id="profileId"
    @done="router.push('/client/profile/measurements/access')"
  />
</template>

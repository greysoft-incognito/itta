<script setup lang="ts">
// Measurement edit — flat list grouped by body region (Torso · Arms ·
// Legs · Head). Tap any zone row to open the ZoneSheet for input.
// Replaces the previous lifted mannequin-stage design — same store +
// same sheet, just a calmer layout that scales to the full 26-zone set.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import ZoneSheet from '@/components/domain/ZoneSheet.vue';
import { ScanEntryButton } from '@/measurement-scan';
import { useMeasurementsStore } from '@/stores/measurements';
import { ZONES, ZONES_BY_GROUP, formatLength } from '@/data/measurement-zones';
import type { MeasurementZone } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const store = useMeasurementsStore();

const profileId = computed(() => route.params.id as string);
const profile = computed(() => store.byId(profileId.value));

const sheetOpen = ref(false);
const activeZone = ref<MeasurementZone | null>(null);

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
  await store.setZone(profile.value.id, z, cm);
  sheetOpen.value = false;
  // Auto-advance to the next unmeasured zone in the list so the user
  // keeps moving without scrolling back to find what's empty.
  const next = ZONES.find((zone) => zone.zone !== z && measured.value[zone.zone] == null);
  activeZone.value = next?.zone ?? null;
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
  <TopBar
    :title="profile?.label ?? 'Measurements'"
    back-fallback="/client/profile/measurements"
  >
    <template v-if="profile" #action>
      <button
        type="button"
        class="text-[11px] font-bold text-ink-2 hover:text-ink-1 bg-warm/60 rounded-full px-3 py-1.5 transition-colors"
        @click="toggleUnit"
      >
        {{ unit === 'cm' ? 'cm → in' : 'in → cm' }}
      </button>
    </template>
  </TopBar>

  <!-- Profile header. No banner, no gradient — just the count + thin
       progress bar sitting on the same white surface as the list. -->
  <section v-if="profile" class="bg-white px-5 pt-3 pb-4">
    <div class="flex items-baseline justify-between gap-3 mb-2">
      <div class="text-sm text-ink-2">
        <span class="font-bold text-ink-1 tabular-nums">{{ completedCount }}</span>
        <span class="text-ink-3"> of </span>
        <span class="tabular-nums">{{ totalZones }}</span>
        <span class="text-ink-3"> measured</span>
      </div>
      <div class="text-[11px] font-bold text-ink-2 tabular-nums">{{ progressPct }}%</div>
    </div>
    <div class="h-1 bg-line rounded-full overflow-hidden">
      <div
        class="h-full transition-[width] duration-500"
        :class="allDone ? 'bg-teal' : 'bg-gold'"
        :style="{ width: `${progressPct}%` }"
      />
    </div>
    <p class="text-[11px] text-ink-3 mt-2 leading-relaxed">
      Tap any zone to enter or update it. Values are stored in cm and convert automatically
      when you switch units.
    </p>
    <!-- Optional secondary CTA. Manual entry stays the default; the
         scan button is a shortcut that pre-fills values for the user
         to verify. -->
    <ScanEntryButton :profile-id="profileId" />
  </section>

  <!-- Sectioned list. One section per body region (Torso · Arms ·
       Legs · Head). Each row is a tap target opening the ZoneSheet. -->
  <template v-if="profile">
    <section
      v-for="section in ZONES_BY_GROUP"
      :key="section.group"
      class="bg-white"
    >
      <h2
        class="px-5 pt-5 pb-2 text-xs font-bold text-ink-3"
      >
        {{ section.label }}
      </h2>
      <button
        v-for="z in section.zones"
        :key="z.zone"
        type="button"
        :class="[
          'w-full flex items-center gap-3 px-5 py-3 border-b border-line/30 transition-colors text-left',
          activeZone === z.zone ? 'bg-warm/40' : 'hover:bg-warm/30',
        ]"
        @click="openZone(z.zone)"
      >
        <!-- Status dot. Teal = measured, gold = active, line = empty. -->
        <span
          :class="[
            'w-2 h-2 rounded-full shrink-0',
            measured[z.zone] != null
              ? 'bg-teal'
              : activeZone === z.zone
                ? 'bg-gold'
                : 'bg-line',
          ]"
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-ink-1 truncate">{{ z.label }}</span>
            <!-- "Estimated" chip lives in the title row so it's near
                 the field name, not competing with the value. Gold
                 tone = high confidence, coral = low confidence
                 (estimator told us the number is shakier). Disappears
                 once the user saves this zone manually. -->
            <span
              v-if="estimatedFor(z.zone) === 'low'"
              class="shrink-0 text-[8.5px] font-bold text-coral bg-coral/10 px-1.5 py-0.5 rounded tracking-wider uppercase"
              >Verify</span
            >
            <span
              v-else-if="estimatedFor(z.zone) === 'high'"
              class="shrink-0 text-[8.5px] font-bold text-gold-dark bg-gold/15 px-1.5 py-0.5 rounded tracking-wider uppercase"
              >Estimated</span
            >
          </div>
          <div class="text-[11px] text-ink-3 truncate mt-0.5">{{ z.sub }}</div>
        </div>
        <div class="shrink-0 text-right">
          <div
            v-if="measured[z.zone] != null"
            class="text-sm font-bold text-ink-1 tabular-nums"
          >
            {{ formatLength(measured[z.zone] as number, unit) }}
          </div>
          <div v-else class="text-[11px] font-semibold text-ink-3">Add</div>
        </div>
        <IconChevronRight :size="14" class="text-ink-3 shrink-0" />
      </button>
    </section>
  </template>

  <!-- Bottom spacer so the action bar doesn't clip the last row. -->
  <div class="h-24" />

  <BottomActionBar
    :variant="allDone ? 'gold' : 'primary'"
    :disabled="!allDone && completedCount === 0"
    :label="
      allDone
        ? 'All set, save profile'
        : completedCount === 0
          ? 'Tap a zone to start'
          : `Continue (${completedCount}/${totalZones})`
    "
    @click="done"
  />

  <ZoneSheet
    v-model="sheetOpen"
    :zone="activeZone"
    :unit="unit"
    :current-cm="activeZone ? (measured[activeZone] as number | undefined) : undefined"
    @save="saveZone"
  />
</template>

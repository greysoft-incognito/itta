<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import MannequinSvg from '@/components/domain/MannequinSvg.vue';
import ZoneSheet from '@/components/domain/ZoneSheet.vue';
import { useMeasurementsStore } from '@/stores/measurements';
import { ZONES, formatLength } from '@/data/measurement-zones';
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
const completedCount = computed(() => Object.values(measured.value).filter((v) => v != null).length);
const totalZones = ZONES.length;
const progressPct = computed(() => Math.round((completedCount.value / totalZones) * 100));
const allDone = computed(() => completedCount.value >= totalZones);

onMounted(async () => {
  await store.load();
});

// If first time and no measurement, auto-open the first un-measured zone for guided flow
watch(
  () => profile.value,
  (p) => {
    if (!p) return;
    if (sheetOpen.value) return;
    const firstUnmeasured = ZONES.find((z) => measured.value[z.zone] == null);
    if (firstUnmeasured && Object.keys(p.values).length === 0) {
      // don't auto-open; let user tap. Just mark first unmeasured as suggested.
      activeZone.value = firstUnmeasured.zone;
    }
  },
);

function openZone(zone: MeasurementZone) {
  activeZone.value = zone;
  sheetOpen.value = true;
}

async function saveZone(cm: number) {
  if (!profile.value || !activeZone.value) return;
  const z = activeZone.value;
  await store.setZone(profile.value.id, z, cm);
  sheetOpen.value = false;
  // Auto-advance: highlight the next unmeasured zone (so user knows where to tap)
  const next = ZONES.find((zone) => zone.zone !== z && measured.value[zone.zone] == null);
  activeZone.value = next?.zone ?? null;
}

async function toggleUnit() {
  if (!profile.value) return;
  // Storage is always cm — switching unit just changes how values display/enter.
  await store.setUnit(profile.value.id, unit.value === 'cm' ? 'in' : 'cm');
}

function done() {
  void router.push('/sewee/profile/measurements');
}
</script>

<template>
  <TopBar :title="profile?.label ?? 'Measurements'" back-fallback="/sewee/profile/measurements" tone="dark">
    <template v-if="profile" #action>
      <button
        type="button"
        class="text-xs font-bold text-white/90 bg-white/10 rounded-full px-3 py-1.5"
        @click="toggleUnit"
      >
        {{ unit === 'cm' ? 'cm → in' : 'in → cm' }}
      </button>
    </template>
  </TopBar>

  <!-- Hero header (overrides TopBar to dark) -->
  <section
    class="relative overflow-hidden px-5 pt-3 pb-4 text-white -mt-[1px]"
    style="background: linear-gradient(160deg,#1A2A3E,#0D1B2A)"
  >
    <div class="font-display text-xl">Your body. Digitised.</div>
    <div class="text-xs text-white/50 mt-1">Tap a zone on the mannequin to measure</div>
  </section>

  <!-- Mannequin stage -->
  <section
    class="min-h-[340px] grid place-items-center relative"
    style="background: linear-gradient(180deg, #F4F1EA 0%, #EBE6DA 100%)"
  >
    <div
      class="absolute top-3 right-3.5 bg-navy-1/90 text-cream px-3 py-1.5 rounded-full text-[10px] font-semibold flex items-center gap-1.5"
    >
      <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-cream fill-none" stroke-width="2">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
      Mannequin · {{ unit }}
    </div>
    <MannequinSvg :measured="measured" :active-zone="activeZone" @tap="openZone" />
  </section>

  <!-- Chip rail -->
  <div class="flex gap-1.5 px-4 py-2.5 overflow-x-auto no-scrollbar">
    <button
      v-for="z in ZONES"
      :key="z.zone"
      type="button"
      :class="[
        'px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border transition-colors',
        measured[z.zone] != null
          ? 'bg-teal-light text-teal border-teal/30'
          : activeZone === z.zone
            ? 'bg-navy-1 text-white border-navy-1'
            : 'bg-white text-ink-3 border-line',
      ]"
      @click="openZone(z.zone)"
    >
      <template v-if="measured[z.zone] != null">
        {{ z.short }} · {{ formatLength(measured[z.zone] as number, unit) }}
      </template>
      <template v-else>{{ z.short }}</template>
    </button>
  </div>

  <!-- Progress bar -->
  <div class="px-5 py-2.5">
    <div class="h-1 bg-navy-1/10 rounded-full overflow-hidden">
      <div
        class="h-full transition-all duration-300"
        :class="allDone ? 'bg-teal' : 'bg-gold'"
        :style="{ width: `${progressPct}%` }"
      />
    </div>
    <div class="flex justify-between mt-1.5 text-[11px]">
      <span class="text-ink-3">{{ profile?.label ?? 'Profile' }}</span>
      <span class="text-navy-1 font-bold">{{ completedCount }} of {{ totalZones }}</span>
    </div>
  </div>

  <!-- Sticky CTA -->
  <div class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent">
    <AppButton
      :variant="allDone ? 'gold' : 'primary'"
      :disabled="!allDone && completedCount === 0"
      @click="done"
    >
      <svg
        v-if="allDone"
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-navy-1 fill-none"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
      {{ allDone ? 'All set — save profile' : completedCount === 0 ? 'Tap a zone to start' : `Continue (${completedCount}/${totalZones})` }}
    </AppButton>
  </div>

  <!-- Zone sheet -->
  <ZoneSheet
    v-model="sheetOpen"
    :zone="activeZone"
    :unit="unit"
    :current-cm="activeZone ? (measured[activeZone] as number | undefined) : undefined"
    @save="saveZone"
  />
</template>

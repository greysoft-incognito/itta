import type { MeasurementProfile, MeasurementZone } from '@/types/domain';
import { computed, ref } from 'vue';

import { completionPercent } from '@/utils/measurements';
import { defineStore } from 'pinia';
import { measurementsApi } from '@/services/api/measurements';
import { useAuthStore } from '@/stores/auth';
import { useGamificationStore } from '@/stores/gamification';

/** Per-zone marker dropped on every value the photo-scan flow pre-fills.
 *  Lives in the store (not the API) — these markers are transient UI
 *  state that disappears once the user has explicitly confirmed each
 *  value. `'high'` / `'low'` track the estimator's own confidence so the
 *  edit list can badge low-confidence rows more loudly. */
export type EstimatedZoneState = 'high' | 'low';

export const useMeasurementsStore = defineStore('measurements', () => {
  const profiles = ref<MeasurementProfile[]>([]);
  const loaded = ref(false);
  const loading = ref(false);

  // Transient marker map for photo-estimated values, keyed by
  // `${profileId}::${zone}`. Populated by `applyEstimatedZones()` from
  // the measurement-scan module; consumed by MeasurementEditPage to
  // render an "Estimated · verify" chip on each affected row. Entries
  // clear as soon as the user opens that zone and saves a value (via
  // `setZone` → `confirmZone`), or wholesale via `clearEstimated()`.
  const estimated = ref<Map<string, EstimatedZoneState>>(new Map());
  const estimateKey = (profileId: string, zone: MeasurementZone) => `${profileId}::${zone}`;

  function estimatedFor(profileId: string) {
    return (zone: MeasurementZone): EstimatedZoneState | undefined =>
      estimated.value.get(estimateKey(profileId, zone));
  }
  function confirmZone(profileId: string, zone: MeasurementZone) {
    const next = new Map(estimated.value);
    if (next.delete(estimateKey(profileId, zone))) estimated.value = next;
  }
  function clearEstimated(profileId?: string) {
    if (!profileId) {
      estimated.value = new Map();
      return;
    }
    const next = new Map(estimated.value);
    for (const k of next.keys()) {
      if (k.startsWith(`${profileId}::`)) next.delete(k);
    }
    estimated.value = next;
  }

  const defaultProfile = computed<MeasurementProfile | null>(() => {
    return profiles.value.find((p) => p.isDefault) ?? profiles.value[0] ?? null;
  });

  const byId = computed(() => {
    return (id: string): MeasurementProfile | null => {
      return profiles.value.find((p) => p.id === id) ?? null;
    };
  });

  async function load(force = false) {
    if (loaded.value && !force) return;

    loading.value = true;

    try {
      profiles.value = await measurementsApi.list();
      loaded.value = true;
    } finally {
      loading.value = false;
    }
  }

  async function create(label: string, unit: 'cm' | 'in' = 'cm') {
    const p = await measurementsApi.create(label, unit);

    profiles.value = [...profiles.value, p];

    return p;
  }

  async function rename(id: string, label: string) {
    const updated = await measurementsApi.rename(id, label);

    if (updated) {
      profiles.value = profiles.value.map((p) => (p.id === id ? updated : p));
    }

    return updated;
  }

  async function remove(id: string) {
    // The backend returns 204 on success and throws otherwise, so reaching
    // past the await means it's gone.
    await measurementsApi.remove(id);

    /*
     * Re-pull since default may have shifted.
     */
    await load(true);

    return true;
  }

  async function setZone(id: string, zone: MeasurementZone, cm: number) {
    const updated = await measurementsApi.setZone(id, zone, cm);

    if (updated) {
      profiles.value = profiles.value.map((p) => (p.id === id ? updated : p));
      // The user has now explicitly confirmed this value — drop any
      // "estimated" badge that was riding on it.
      confirmZone(id, zone);

      if (completionPercent(updated) === 100) {
        const auth = useAuthStore();

        if (auth.user?.role === 'client') {
          useGamificationStore().track('measurement-profile-completed', {
            key: `measure-${updated.id}`,
          });
        }
      }
    }

    return updated;
  }

  /**
   * Apply a batch of photo-estimated zone values to a profile in one
   * pass. Values are persisted through the same `/measurements/:id`
   * route the manual flow uses (no new endpoint), and each zone is
   * tagged in the transient `estimated` map so the edit list can
   * badge rows for the user to verify.
   *
   * Called by the measurement-scan module; the module never reaches
   * into store internals — this action is the only seam.
   */
  async function applyEstimatedZones(
    profileId: string,
    zones: Partial<Record<MeasurementZone, number>>,
    confidence: Partial<Record<MeasurementZone, EstimatedZoneState>> = {},
  ): Promise<{ profile: MeasurementProfile | null; failedZones: MeasurementZone[] }> {
    const entries = Object.entries(zones) as [MeasurementZone, number][];
    if (!entries.length) return { profile: null, failedZones: [] };

    // Persist sequentially via `measurementsApi.setZone` rather than
    // the store's `setZone`, because the store action clears the
    // "estimated" marker on save (treating it as a user confirmation).
    // The scan flow needs the markers to stay so the edit list can
    // ask the user to verify each value.
    //
    // A per-zone failure (e.g. the backend rejecting one out-of-range
    // estimate with a 422) must NOT abort the batch — that used to
    // strand the profile half-saved with no markers. Save what saves,
    // report what doesn't.
    let last: MeasurementProfile | null = null;
    const saved: MeasurementZone[] = [];
    const failedZones: MeasurementZone[] = [];
    for (const [zone, cm] of entries) {
      try {
        const updated = await measurementsApi.setZone(profileId, zone, cm);
        if (updated) {
          last = updated;
          profiles.value = profiles.value.map((p) => (p.id === profileId ? updated : p));
        }
        saved.push(zone);
      } catch {
        failedZones.push(zone);
      }
    }

    // Set markers after persistence so a failed setZone call doesn't
    // leave the edit list claiming things are estimated that never
    // landed on the server — only zones that actually saved get one.
    const nextEstimated = new Map(estimated.value);
    for (const zone of saved) {
      nextEstimated.set(estimateKey(profileId, zone), confidence[zone] ?? 'low');
    }
    estimated.value = nextEstimated;

    // Fire the completion gamification event if the batch finished
    // off the profile — mirrors what `setZone` does for individual
    // saves, since we bypassed it above.
    if (last && completionPercent(last) === 100) {
      const auth = useAuthStore();
      if (auth.user?.role === 'client') {
        useGamificationStore().track('measurement-profile-completed', {
          key: `measure-${last.id}`,
        });
      }
    }

    return { profile: last, failedZones };
  }

  async function setUnit(id: string, unit: 'cm' | 'in') {
    const updated = await measurementsApi.setUnit(id, unit);

    if (updated) {
      profiles.value = profiles.value.map((p) => (p.id === id ? updated : p));
    }

    return updated;
  }

  async function setDefault(id: string) {
    const updated = await measurementsApi.setDefault(id);

    if (updated) {
      await load(true);
    }

    return updated;
  }

  return {
    profiles,
    loaded,
    loading,
    estimated,

    defaultProfile,
    byId,
    estimatedFor,

    load,
    create,
    rename,
    remove,
    setZone,
    setUnit,
    setDefault,
    applyEstimatedZones,
    confirmZone,
    clearEstimated,
  };
});
// Measurement profiles are server-owned; they are NOT persisted. Persisting them
// (with `loaded`) made `load()` early-return with stale ids across sessions/seeds,
// which surfaced as "Measurement profile not found" when attaching to a request.

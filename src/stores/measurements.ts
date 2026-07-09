import type { MeasurementProfile, MeasurementZone } from '@/types/domain';
import { computed, ref } from 'vue';

import { completionPercent } from '@/utils/measurements';
import { defineStore } from 'pinia';
import { measurementsApi, type MeasurementCategoryPayload } from '@/services/api/measurements';
import { ZONE_BY_KEY, type ZoneGroup } from '@/data/measurement-zones';
import { issueMessage, validateValues, validateZoneValue } from '@/utils/measurement-validation';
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

  // Marker map for photo-estimated values, keyed by `${profileId}::${zone}`.
  // Populated by `applyEstimatedZones()` from the measurement-scan module;
  // consumed by MeasurementEditPage to render an "Estimated / Verify" chip
  // on each affected row. An entry survives until the user ATTENDS to the
  // zone — confirms the value as accurate or updates it (`confirmZone`) —
  // and is persisted in localStorage so a reload doesn't silently drop the
  // "this number came from a photo, please check it" signal.
  //
  // localStorage is a device-local stopgap: the durable home for these
  // flags is the profile record itself (see BACKEND_TODO — per-zone
  // `estimated` state), at which point this block reads from the API.
  const ESTIMATED_LS_KEY = 'itta:measurements:estimated:v1';
  function loadPersistedEstimated(): Map<string, EstimatedZoneState> {
    try {
      const raw = localStorage.getItem(ESTIMATED_LS_KEY);
      if (!raw) return new Map();
      return new Map(Object.entries(JSON.parse(raw) as Record<string, EstimatedZoneState>));
    } catch {
      return new Map();
    }
  }
  function persistEstimated(map: Map<string, EstimatedZoneState>) {
    try {
      localStorage.setItem(ESTIMATED_LS_KEY, JSON.stringify(Object.fromEntries(map)));
    } catch {
      /* storage full / private mode — badges stay session-only */
    }
  }
  const estimated = ref<Map<string, EstimatedZoneState>>(loadPersistedEstimated());
  const estimateKey = (profileId: string, zone: MeasurementZone) => `${profileId}::${zone}`;
  function setEstimated(next: Map<string, EstimatedZoneState>) {
    estimated.value = next;
    persistEstimated(next);
  }

  function estimatedFor(profileId: string) {
    return (zone: MeasurementZone): EstimatedZoneState | undefined =>
      estimated.value.get(estimateKey(profileId, zone));
  }
  function confirmZone(profileId: string, zone: MeasurementZone) {
    const next = new Map(estimated.value);
    if (next.delete(estimateKey(profileId, zone))) setEstimated(next);
  }
  function clearEstimated(profileId?: string) {
    if (!profileId) {
      setEstimated(new Map());
      return;
    }
    const next = new Map(estimated.value);
    for (const k of next.keys()) {
      if (k.startsWith(`${profileId}::`)) next.delete(k);
    }
    setEstimated(next);
  }

  const defaultProfile = computed<MeasurementProfile | null>(() => {
    return profiles.value.find((p) => p.isDefault) ?? profiles.value[0] ?? null;
  });

  const byId = computed(() => {
    return (id: string): MeasurementProfile | null => {
      return profiles.value.find((p) => p.id === id) ?? null;
    };
  });

  /**
   * Merge server-owned estimate flags into the marker map. The backend is
   * the durable home for these (they must follow the account across
   * devices — BACKEND_TODO §8.n); whenever a profile arrives carrying
   * `estimatedZones`, the server's view REPLACES the local one for that
   * profile. Profiles without the field (backend not shipped yet) keep
   * whatever the device-local stopgap has.
   */
  function syncEstimatedFromProfiles(list: MeasurementProfile[]) {
    let changed = false;
    const next = new Map(estimated.value);
    for (const p of list) {
      if (p.estimatedZones == null) continue;
      changed = true;
      for (const k of next.keys()) {
        if (k.startsWith(`${p.id}::`)) next.delete(k);
      }
      for (const [zone, state] of Object.entries(p.estimatedZones) as [
        MeasurementZone,
        EstimatedZoneState,
      ][]) {
        next.set(estimateKey(p.id, zone), state);
      }
    }
    if (changed) setEstimated(next);
  }

  async function load(force = false) {
    if (loaded.value && !force) return;

    loading.value = true;

    try {
      profiles.value = await measurementsApi.list();
      syncEstimatedFromProfiles(profiles.value);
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

  /**
   * Group a complete values map by body-region category — the wire shape
   * the backend expects on EVERY zone write (full-object resubmission).
   */
  function groupValues(
    values: Partial<Record<MeasurementZone, number>>,
  ): MeasurementCategoryPayload[] {
    const GROUP_ORDER: ZoneGroup[] = ['torso', 'arms', 'legs', 'head'];
    const byGroup = new Map<ZoneGroup, Partial<Record<MeasurementZone, number>>>();
    for (const [zone, cm] of Object.entries(values) as [MeasurementZone, number][]) {
      if (cm == null) continue;
      const group = ZONE_BY_KEY[zone]?.group ?? 'torso';
      if (!byGroup.has(group)) byGroup.set(group, {});
      byGroup.get(group)![zone] = cm;
    }
    return GROUP_ORDER.filter((g) => byGroup.has(g)).map((g) => ({
      category: g,
      values: byGroup.get(g)!,
    }));
  }

  /** Current values for a profile, from the store or (fallback) the API. */
  async function currentValues(id: string): Promise<Partial<Record<MeasurementZone, number>>> {
    const local = profiles.value.find((p) => p.id === id);
    if (local) return { ...local.values };
    const remote = await measurementsApi.detail(id);
    return { ...(remote?.values ?? {}) };
  }

  async function setZone(id: string, zone: MeasurementZone, cm: number) {
    // Gate the new value before it goes anywhere near the wire — same
    // ranges the backend enforces, so a failure here reads identically
    // to the server's own 422 message.
    const issue = validateZoneValue(zone, cm);
    if (issue) throw new Error(issueMessage(issue));

    // Single-value edit still resubmits the WHOLE object: merge the
    // change into the profile's complete values map and send everything
    // in one grouped request — the backend's unit of update is the full
    // object, not an individual zone. Any stored value that has somehow
    // gone invalid (range drift, old bad data) is dropped from the
    // resubmission rather than poisoning the whole request.
    const merged = await currentValues(id);
    merged[zone] = cm;
    const { valid } = validateValues(merged);
    const updated = await measurementsApi.updateZones(id, groupValues(valid));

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
   * Remove a zone's value entirely. With the full-object contract this is
   * a resubmission of the complete values map WITHOUT that zone — the
   * backend must treat the grouped payload as the authoritative set
   * (see BACKEND_TODO: replace semantics). Any estimated badge on the
   * zone goes with it.
   */
  async function removeZone(id: string, zone: MeasurementZone) {
    const merged = await currentValues(id);
    if (merged[zone] == null) return byId.value(id);
    delete merged[zone];
    const { valid } = validateValues(merged);
    const updated = await measurementsApi.updateZones(id, groupValues(valid));

    if (updated) {
      profiles.value = profiles.value.map((p) => (p.id === id ? updated : p));
      confirmZone(id, zone);
    }
    return updated;
  }

  /**
   * Apply a batch of photo-estimated zone values to a profile in ONE
   * request. The estimates are merged over the profile's existing values
   * and the WHOLE object is resubmitted, grouped per category — the
   * backend's unit of update is the full object. Each estimated zone is
   * tagged in the transient `estimated` map so the edit list can badge
   * rows for the user to verify.
   *
   * Called by the measurement-scan module; the module never reaches
   * into store internals — this action is the only seam. We bypass the
   * store's `setZone` because that clears the "estimated" marker on
   * save (treating it as a user confirmation).
   */
  async function applyEstimatedZones(
    profileId: string,
    zones: Partial<Record<MeasurementZone, number>>,
    confidence: Partial<Record<MeasurementZone, EstimatedZoneState>> = {},
  ): Promise<{ profile: MeasurementProfile | null; failedZones: MeasurementZone[] }> {
    const entries = Object.entries(zones) as [MeasurementZone, number][];
    if (!entries.length) return { profile: null, failedZones: [] };

    // Merge estimates over whatever the profile already holds, validate
    // the complete map through the shared gate, then resubmit the whole
    // object in one grouped request. Invalid values (out-of-range
    // estimates the caller didn't filter, stale bad data) are dropped
    // and reported back as failedZones instead of 422-ing the request.
    const merged = await currentValues(profileId);
    for (const [zone, cm] of entries) merged[zone] = cm;
    const { valid, issues } = validateValues(merged);
    const failedZones = issues.map((i) => i.zone).filter((z) => zones[z] != null);

    // Tell the backend which submitted zones are unverified estimates so
    // the flags persist server-side and follow the account across devices
    // (BACKEND_TODO §8.n; older backends ignore the extra field and the
    // device-local copy below covers the gap).
    const estimatedFlags: Partial<Record<MeasurementZone, EstimatedZoneState>> = {};
    for (const [zone] of entries) {
      if (valid[zone] != null) estimatedFlags[zone] = confidence[zone] ?? 'low';
    }

    let last: MeasurementProfile | null = null;
    const updated = await measurementsApi.updateZones(
      profileId,
      groupValues(valid),
      estimatedFlags,
    );
    if (updated) {
      last = updated;
      profiles.value = profiles.value.map((p) => (p.id === profileId ? updated : p));
    }

    // Set markers after persistence so a failed request doesn't leave
    // the edit list claiming things are estimated that never landed on
    // the server — only estimated zones that actually made it into the
    // payload get one (pre-existing values that travelled along in the
    // resubmission do not).
    const nextEstimated = new Map(estimated.value);
    for (const [zone] of entries) {
      if (valid[zone] == null) continue;
      nextEstimated.set(estimateKey(profileId, zone), confidence[zone] ?? 'low');
    }
    setEstimated(nextEstimated);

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

    // failedZones = estimated zones the validation gate dropped from the
    // payload; the caller names them so the user can enter those manually.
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
    removeZone,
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

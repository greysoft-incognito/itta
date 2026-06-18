import type { MeasurementProfile, MeasurementZone } from '@/types/domain';
import { computed, ref } from 'vue';

import { completionPercent } from '@/data/measurements-mock';
import { defineStore } from 'pinia';
import { measurementsApi } from '@/services/api/measurements';
import { useAuthStore } from '@/stores/auth';
import { useGamificationStore } from '@/stores/gamification';

export const useMeasurementsStore = defineStore(
  'measurements',
  () => {
    const profiles = ref<MeasurementProfile[]>([]);
    const loaded = ref(false);
    const loading = ref(false);

    const defaultProfile = computed<MeasurementProfile | null>(() => {
      return profiles.value.find((p) => p.isDefault) ?? profiles.value[0] ?? null;
    });

    const byId = computed(() => {
      return (id: string): MeasurementProfile | null => {
        return profiles.value.find((p) => p.id === id) ?? null;
      };
    });

    async function load (force = false) {
      if (loaded.value && !force) return;

      loading.value = true;

      try {
        profiles.value = await measurementsApi.list();
        loaded.value = true;
      } finally {
        loading.value = false;
      }
    }

    async function create (label: string, unit: 'cm' | 'in' = 'cm') {
      const p = await measurementsApi.create(label, unit);

      profiles.value = [...profiles.value, p];

      return p;
    }

    async function rename (id: string, label: string) {
      const updated = await measurementsApi.rename(id, label);

      if (updated) {
        profiles.value = profiles.value.map((p) => (p.id === id ? updated : p));
      }

      return updated;
    }

    async function remove (id: string) {
      // The backend returns 204 on success and throws otherwise, so reaching
      // past the await means it's gone.
      await measurementsApi.remove(id);

      /*
       * Re-pull since default may have shifted.
       */
      await load(true);

      return true;
    }

    async function setZone (id: string, zone: MeasurementZone, cm: number) {
      const updated = await measurementsApi.setZone(id, zone, cm);

      if (updated) {
        profiles.value = profiles.value.map((p) => (p.id === id ? updated : p));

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

    async function setUnit (id: string, unit: 'cm' | 'in') {
      const updated = await measurementsApi.setUnit(id, unit);

      if (updated) {
        profiles.value = profiles.value.map((p) => (p.id === id ? updated : p));
      }

      return updated;
    }

    async function setDefault (id: string) {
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

      defaultProfile,
      byId,

      load,
      create,
      rename,
      remove,
      setZone,
      setUnit,
      setDefault,
    };
  },
);
// Measurement profiles are server-owned; they are NOT persisted. Persisting them
// (with `loaded`) made `load()` early-return with stale ids across sessions/seeds,
// which surfaced as "Measurement profile not found" when attaching to a request.

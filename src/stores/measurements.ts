import { defineStore } from 'pinia';
import type { MeasurementProfile, MeasurementZone } from '@/types/domain';
import { measurementsApi } from '@/services/api/measurements';
import { completionPercent } from '@/data/measurements-mock';
import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';

interface State {
  profiles: MeasurementProfile[];
  loaded: boolean;
  loading: boolean;
}

export const useMeasurementsStore = defineStore('measurements', {
  state: (): State => ({
    profiles: [],
    loaded: false,
    loading: false,
  }),
  getters: {
    defaultProfile: (s): MeasurementProfile | null =>
      s.profiles.find((p) => p.isDefault) ?? s.profiles[0] ?? null,
    byId: (s) => (id: string) => s.profiles.find((p) => p.id === id) ?? null,
  },
  actions: {
    async load(force = false) {
      if (this.loaded && !force) return;
      this.loading = true;
      try {
        this.profiles = await measurementsApi.list();
        this.loaded = true;
      } finally {
        this.loading = false;
      }
    },
    async create(label: string, unit: 'cm' | 'in' = 'cm') {
      const p = await measurementsApi.create(label, unit);
      this.profiles = [...this.profiles, p];
      return p;
    },
    async rename(id: string, label: string) {
      const updated = await measurementsApi.rename(id, label);
      if (updated) this.profiles = this.profiles.map((p) => (p.id === id ? updated : p));
      return updated;
    },
    async remove(id: string) {
      const ok = await measurementsApi.remove(id);
      if (ok) {
        await this.load(true); // re-pull, since default may have shifted
      }
      return ok;
    },
    async setZone(id: string, zone: MeasurementZone, cm: number) {
      const updated = await measurementsApi.setZone(id, zone, cm);
      if (updated) {
        this.profiles = this.profiles.map((p) => (p.id === id ? updated : p));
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
    },
    async setUnit(id: string, unit: 'cm' | 'in') {
      const updated = await measurementsApi.setUnit(id, unit);
      if (updated) this.profiles = this.profiles.map((p) => (p.id === id ? updated : p));
      return updated;
    },
    async setDefault(id: string) {
      const updated = await measurementsApi.setDefault(id);
      if (updated) await this.load(true);
      return updated;
    },
  },
});

import { defineStore } from 'pinia';
import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';

function track(type: 'design-saved' | 'creator-followed', key: string) {
  const auth = useAuthStore();
  if (!auth.user || auth.user.role !== 'client') return;
  useGamificationStore().track(type, { key });
}

interface WishlistState {
  designs: string[]; // design ids
  fabrics: string[]; // fabric ids
  creators: string[]; // creator ids you follow
  clients: string[]; // client ids you follow
  seeded: boolean; // demo seed has run once
}

export const useWishlistStore = defineStore('wishlist', {
  state: (): WishlistState => ({
    designs: [],
    fabrics: [],
    creators: [],
    clients: [],
    seeded: false,
  }),
  persist: {
    key: 'itta.wishlist.v2',
  },
  getters: {
    hasDesign: (s) => (id: string) => s.designs.includes(id),
    hasFabric: (s) => (id: string) => s.fabrics.includes(id),
    hasCreator: (s) => (id: string) => s.creators.includes(id),
    hasClient: (s) => (id: string) => s.clients.includes(id),
    followingCount: (s) => s.creators.length + s.clients.length,
    totalCount: (s) => s.designs.length + s.fabrics.length + s.creators.length,
  },
  actions: {
    toggleDesign(id: string) {
      const i = this.designs.indexOf(id);
      if (i >= 0) this.designs.splice(i, 1);
      else {
        this.designs.push(id);
        track('design-saved', `design-${id}`);
      }
    },
    toggleFabric(id: string) {
      const i = this.fabrics.indexOf(id);
      if (i >= 0) this.fabrics.splice(i, 1);
      else this.fabrics.push(id);
    },
    toggleCreator(id: string) {
      const i = this.creators.indexOf(id);
      if (i >= 0) this.creators.splice(i, 1);
      else {
        this.creators.push(id);
        track('creator-followed', `follow-${id}`);
      }
    },
    toggleClient(id: string) {
      const i = this.clients.indexOf(id);
      if (i >= 0) this.clients.splice(i, 1);
      else this.clients.push(id);
    },
    clear() {
      this.designs = [];
      this.fabrics = [];
      this.creators = [];
      this.clients = [];
    },
    /** One-time demo seed so the Demo Client account feels lived-in. */
    seedDemo() {
      if (this.seeded || this.totalCount > 0) {
        this.seeded = true;
        return;
      }
      this.designs = ['des-001', 'des-003', 'des-005'];
      this.fabrics = ['fab-002', 'fab-007'];
      this.creators = ['creator-001', 'creator-007'];
      this.seeded = true;
    },
  },
});

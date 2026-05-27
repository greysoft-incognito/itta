import { defineStore } from 'pinia';

interface WishlistState {
  designs: string[]; // design ids
  fabrics: string[]; // fabric ids
  fashioners: string[]; // fashioner ids
  seeded: boolean; // demo seed has run once
}

export const useWishlistStore = defineStore('wishlist', {
  state: (): WishlistState => ({
    designs: [],
    fabrics: [],
    fashioners: [],
    seeded: false,
  }),
  persist: {
    key: 'itta.wishlist',
  },
  getters: {
    hasDesign: (s) => (id: string) => s.designs.includes(id),
    hasFabric: (s) => (id: string) => s.fabrics.includes(id),
    hasFashioner: (s) => (id: string) => s.fashioners.includes(id),
    totalCount: (s) => s.designs.length + s.fabrics.length + s.fashioners.length,
  },
  actions: {
    toggleDesign(id: string) {
      const i = this.designs.indexOf(id);
      if (i >= 0) this.designs.splice(i, 1);
      else this.designs.push(id);
    },
    toggleFabric(id: string) {
      const i = this.fabrics.indexOf(id);
      if (i >= 0) this.fabrics.splice(i, 1);
      else this.fabrics.push(id);
    },
    toggleFashioner(id: string) {
      const i = this.fashioners.indexOf(id);
      if (i >= 0) this.fashioners.splice(i, 1);
      else this.fashioners.push(id);
    },
    clear() {
      this.designs = [];
      this.fabrics = [];
      this.fashioners = [];
    },
    /** One-time demo seed so the Demo Sewee account feels lived-in. */
    seedDemo() {
      if (this.seeded || this.totalCount > 0) {
        this.seeded = true;
        return;
      }
      this.designs = ['des-001', 'des-003', 'des-005'];
      this.fabrics = ['fab-002', 'fab-007'];
      this.fashioners = ['fash-001', 'fash-007'];
      this.seeded = true;
    },
  },
});

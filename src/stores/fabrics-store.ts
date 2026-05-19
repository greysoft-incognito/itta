import { defineStore } from 'pinia';
import type { FabricItem } from 'src/types/domain';
import { fabricsApi } from 'src/services/api/fabricsApi';

interface FabricsState {
  items: FabricItem[];
  selected: FabricItem | null;
}

export const useFabricsStore = defineStore('fabrics', {
  state: (): FabricsState => ({
    items: [],
    selected: null,
  }),
  actions: {
    async fetchFabrics() {
      const response = await fabricsApi.fetchFabrics();
      this.items = response.data;
    },
    async lookupByTag(tag: string) {
      const response = await fabricsApi.lookupByTag(tag);
      this.selected = response.data;
      return response.data;
    },
    setSelectedFabric(item: FabricItem | null) {
      this.selected = item;
    },
  },
});

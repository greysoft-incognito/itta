import { defineStore } from 'pinia';
import type { DesignItem } from 'src/types/domain';
import { designsApi } from 'src/services/api/designsApi';

interface DesignsState {
  items: DesignItem[];
  featured: DesignItem[];
  filters: {
    category?: string;
    size?: string;
    priceMin?: number;
    priceMax?: number;
    location?: string;
    rating?: number;
    search?: string;
    searchActive?: boolean;
  };
  hasLoaded: boolean;
}

export const useDesignsStore = defineStore('designs', {
  state: (): DesignsState => ({
    items: [],
    featured: [],
    filters: {},
    hasLoaded: false,
  }),
  actions: {
    setFilters(filters: DesignsState['filters']) {
      this.filters = { ...this.filters, ...filters };
    },
    setItems(items: DesignItem[]) {
      this.items = items;
    },
    async fetchDesigns() {
      if (this.hasLoaded) return;
      const response = await designsApi.fetchDesigns(this.filters);
      this.items = response.data;
      if (!this.featured.length) {
        this.featured = response.data;
      }
      this.hasLoaded = true;
    },
    async fetchFeatured() {
      const response = await designsApi.fetchDesigns();
      this.featured = response.data;
    },
    async lookupByTag(tag: string) {
      const response = await designsApi.lookupByTag(tag);
      return response.data;
    },
    async toggleBookmark(id: string) {
      const design = this.items.find((item) => item.id === id);
      if (design) {
        design.isBookmarked = !design.isBookmarked;
      }
      const response = await designsApi.bookmark(id);
      const updated = response.data;
      const index = this.items.findIndex((item) => item.id === id);
      if (index >= 0) this.items[index] = updated;
    },
  },
});

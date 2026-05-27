import { defineStore } from 'pinia';

interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export const useUiStore = defineStore('ui', {
  state: () => ({
    toasts: [] as Toast[],
    activeSheet: null as string | null,
  }),
  actions: {
    toast(message: string, type: Toast['type'] = 'info') {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      this.toasts.push({ id, message, type });
      window.setTimeout(() => this.dismiss(id), 3500);
    },
    dismiss(id: string) {
      this.toasts = this.toasts.filter((t) => t.id !== id);
    },
    openSheet(key: string) {
      this.activeSheet = key;
    },
    closeSheet() {
      this.activeSheet = null;
    },
  },
});

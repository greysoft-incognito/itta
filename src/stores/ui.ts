import { defineStore } from 'pinia';

interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'coin';
}

export interface CoinBurst {
  id: string;
  amount: number;
  kind: 'earn' | 'claim' | 'tier-up';
}

export const useUiStore = defineStore('ui', {
  state: () => ({
    toasts: [] as Toast[],
    activeSheet: null as string | null,
    /** Coin-burst event queue. Host watches and pops by id. */
    coinBursts: [] as CoinBurst[],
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
    coinBurst(amount: number, kind: CoinBurst['kind'] = 'earn') {
      if (amount <= 0) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      this.coinBursts.push({ id, amount, kind });
      window.setTimeout(() => this.popCoinBurst(id), 1400);
    },
    popCoinBurst(id: string) {
      this.coinBursts = this.coinBursts.filter((b) => b.id !== id);
    },
  },
});

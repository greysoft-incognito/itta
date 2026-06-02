// User UI preferences — persisted across sessions.
// Currently houses the flat-design experiment toggle. Add other look-and-feel
// flags here when they come up; keep server-owned settings (notifications,
// region, etc.) in their own stores or behind the API.

import { defineStore } from 'pinia';

interface PrefsState {
  /** Experimental flat-design layout: grey body bg, white section wrappers,
   *  edge-to-edge cards in the trending-styles feed. */
  flatDesign: boolean;
}

export const usePrefsStore = defineStore('prefs', {
  state: (): PrefsState => ({ flatDesign: false }),
  persist: { key: 'itta.prefs' },
  actions: {
    setFlatDesign(on: boolean) {
      this.flatDesign = on;
    },
    toggleFlatDesign() {
      this.flatDesign = !this.flatDesign;
    },
  },
});

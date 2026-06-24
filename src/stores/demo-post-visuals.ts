// Local-only demo placeholder for sew-post visuals while the backend
// upload pipeline is broken. The user opts in via a "Use demo visuals"
// toggle at post-creation time; after the server returns the new post,
// we record `{ postId → count }` here. Wherever the post is rendered
// (SewPostCard, SewPostDetailPage), the visuals computation merges in N
// synthetic PostVisual entries pointing at `/svg/sew-post-demo.svg`.
//
// Persisted to localStorage so a demo'd post still shows its placeholders
// across reloads. Drop this store + its consumers once real uploads land.

import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { PostVisual } from '@/types/domain';

const DEMO_SRC = '/svg/sew-post-demo.svg';
const DEMO_SWATCH = 'linear-gradient(135deg, #F4F1EA, #E5DEC9)';

export const useDemoPostVisualsStore = defineStore(
  'demo-post-visuals',
  () => {
    const counts = ref<Record<string, number>>({});

    function set(postId: string, count: number) {
      if (count <= 0) {
        delete counts.value[postId];
        return;
      }
      counts.value[postId] = Math.min(10, Math.max(1, Math.floor(count)));
    }

    function get(postId: string): number {
      return counts.value[postId] ?? 0;
    }

    /** Build N synthetic PostVisual placeholders for a given post id. */
    function visualsFor(postId: string): PostVisual[] {
      const n = get(postId);
      if (!n) return [];
      return Array.from({ length: n }, () => ({
        kind: 'upload' as const,
        src: DEMO_SRC,
        swatch: DEMO_SWATCH,
        label: 'Demo',
      }));
    }

    return { counts, set, get, visualsFor };
  },
  {
    persist: {
      key: 'itta.demo-post-visuals.v1',
    },
  },
);

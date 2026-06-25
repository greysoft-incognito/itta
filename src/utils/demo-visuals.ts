// Sew-post demo-visuals are encoded onto the post itself as a synthetic tag
// (`__demo:N`) so the placeholder count round-trips through the backend.
// Anywhere a post is rendered, parse the count from its tags and inject N
// synthetic PostVisual entries flagged `isDemo: true`. Drop the whole module
// once the real upload pipeline lands.

import type { PostVisual } from '@/types/domain';

const DEMO_TAG_PREFIX = '__demo:';
const DEMO_SWATCH = 'linear-gradient(135deg, #F4F1EA, #E5DEC9)';
const MAX_DEMO = 10;

function clamp(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(MAX_DEMO, Math.max(1, Math.floor(n)));
}

export function encodeDemoTag(count: number): string {
  return `${DEMO_TAG_PREFIX}${clamp(count)}`;
}

export function parseDemoCount(tags: readonly string[] | undefined): number {
  if (!tags?.length) return 0;
  for (const t of tags) {
    if (t.startsWith(DEMO_TAG_PREFIX)) {
      const n = Number.parseInt(t.slice(DEMO_TAG_PREFIX.length), 10);
      const c = clamp(n);
      if (c > 0) return c;
    }
  }
  return 0;
}

export function stripDemoTags(tags: readonly string[] | undefined): string[] {
  if (!tags?.length) return [];
  return tags.filter((t) => !t.startsWith(DEMO_TAG_PREFIX));
}

export function buildDemoVisuals(count: number): PostVisual[] {
  const n = clamp(count);
  if (!n) return [];
  return Array.from({ length: n }, () => ({
    kind: 'upload' as const,
    swatch: DEMO_SWATCH,
    label: 'Demo',
    isDemo: true,
  }));
}

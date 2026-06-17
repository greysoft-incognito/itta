// Fashion ID resolver — maps an `ITT-{TYPE}-{SUFFIX}` id to its resource.
// Wired to itta-api (FashionIdController) via Alova.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { FashionId } from '@/types/domain';

export type ResolvedStyleKind = 'design' | 'fabric';

/** A tagged-style chip resolved from a Fashion ID (designs/fabrics only). */
export interface ResolvedStyle {
  kind: ResolvedStyleKind;
  fashionId: FashionId;
  label: string;
  swatch: string;
  imageUrl?: string;
}

interface FashionIdResolution {
  fashionId: FashionId;
  type: string; // design | fabric | user | catalog | ready_made | accessory
  resolvedResource: Record<string, unknown>;
}

function toResolvedStyle(r: FashionIdResolution): ResolvedStyle | null {
  if (r.type !== 'design' && r.type !== 'fabric') return null;
  const x = r.resolvedResource;
  const images = Array.isArray(x.images) ? (x.images as string[]) : undefined;
  return {
    kind: r.type,
    fashionId: r.fashionId,
    label: String(x.name ?? x.title ?? x.label ?? ''),
    swatch: String(x.swatch ?? ''),
    imageUrl: (x.imageUrl as string) ?? images?.[0] ?? undefined,
  };
}

export const fashionIdApi = {
  // GET /fashion-id/:fashionId — full resolution (404 if unknown).
  resolve: (fashionId: string) =>
    alova.Get<FashionIdResolution, ApiResponse<FashionIdResolution>>(`/fashion-id/${fashionId}`, {
      transform: (res) => res.data,
    }),

  // Resolve specifically to a tagged-style chip; `null` if the id is not a
  // design/fabric (the only kinds taggable on a sew post).
  resolveStyle: (fashionId: string) =>
    alova.Get<ResolvedStyle | null, ApiResponse<FashionIdResolution>>(`/fashion-id/${fashionId}`, {
      transform: (res) => toResolvedStyle(res.data),
    }),
};

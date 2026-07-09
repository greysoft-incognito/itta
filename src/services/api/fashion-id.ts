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

/**
 * Resolve a Fashion ID to the in-app route that shows the resource.
 * Returns null when the id doesn't resolve (unknown / not permitted) or
 * resolves to a kind without a page. Private kinds — orders (ITT-O-…)
 * and rental BOOKINGS — are not served by the public resolver; callers
 * match those against the user's own lists first (see SearchPage).
 * Field extraction is defensive: the resolver's resource shapes vary by
 * kind and BACKEND_TODO §8.t is still confirming them.
 */
export async function resolveFashionIdRoute(fashionId: string): Promise<string | null> {
  try {
    const r = await fashionIdApi.resolve(fashionId);
    const x = r.resolvedResource ?? {};
    const rid = x.id ? String(x.id) : '';
    const listing = String((x.listingId as string) ?? (x.marketListingId as string) ?? '');
    switch (r.type) {
      case 'design':
        return rid ? `/designs/${rid}` : null;
      case 'fabric':
        // Fabrics open via their marketplace listing, not their listable id.
        return listing ? `/marketplace/${listing}` : null;
      case 'catalog':
        return rid ? `/catalogs/${rid}` : null;
      case 'ready_made':
      case 'accessory':
        return listing || rid ? `/marketplace/${listing || rid}` : null;
      case 'user': {
        const role = String((x.role as string) ?? (x.activeRole as string) ?? '');
        if (role === 'client') return rid ? `/clients/${rid}` : null;
        // Tailors are the public-profile default (sellers/curators have no
        // public page today).
        return rid ? `/tailors/${rid}` : null;
      }
      default:
        return null;
    }
  } catch {
    return null;
  }
}

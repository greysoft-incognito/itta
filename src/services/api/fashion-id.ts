// Fashion ID resolver — maps an `ITT-{TYPE}-{SUFFIX}` id to its resource.
// Wired to itta-api (FashionIdController) via Alova.

import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { FashionId } from '@/types/domain';
import { parseFashionId } from '@/utils/fashion-id';
import { ordersApi } from '@/services/api/orders';
import { rentalsApi } from '@/services/api/rentals';
import { sewPostsApi } from '@/services/api/sew-posts';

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
 * Resolve a PUBLIC Fashion ID to the in-app route that shows the
 * resource. Returns null when the id doesn't resolve (unknown / not
 * permitted) or resolves to a kind without a page. Private kinds —
 * orders (ITT-O-…) and rental BOOKINGS — are not served by the public
 * resolver; use resolveFashionIdTarget below, which tries the user's
 * own lists first. Field extraction is defensive: the resolver's
 * resource shapes vary by kind and BACKEND_TODO §8.t is still
 * confirming them.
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

/**
 * Full Fashion-ID → route resolution including PRIVATE kinds: own sew
 * orders (ITT-O-…) and rental bookings match against the user's lists;
 * 'R' falls through to the public resolver (ready-made products share
 * the letter); posts go via list search until resolver coverage lands
 * (§8.t). Every lookup fails soft to null — ID navigation must never
 * dead-end on a raw error. Shared by SearchPage and /id/:fashionId.
 */
export async function resolveFashionIdTarget(input: string): Promise<string | null> {
  const parsed = parseFashionId(input);
  if (!parsed) return null;
  const { type, id } = parsed;

  if (type === 'O') {
    const mine = await ordersApi.list({ perPage: 50 }).catch(() => null);
    const hit = mine?.data.find((o) => o.fashionId === id);
    return hit ? `/client/orders/${hit.id}` : null;
  }
  if (type === 'R') {
    const mine = await rentalsApi.mine().catch(() => null);
    const hit = mine?.find((r) => r.fashionId === id);
    if (hit) return `/client/rentals/${hit.id}`;
    // fall through — ITT-R-… may be a ready-made product
  }
  if (type === 'P') {
    const res = await sewPostsApi.list({ search: id, perPage: 50 }).catch(() => null);
    const hit = res?.data.find((p) => p.fashionId === id);
    return hit ? `/client/posts/${hit.id}` : null;
  }
  return resolveFashionIdRoute(id);
}

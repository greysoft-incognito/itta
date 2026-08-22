import type { FashionId, FashionIdType } from '@/types/domain';

// Canonical Fashion-ID grammar (frontend mirror of the backend
// FashionIdController; contract documented in BACKEND_TODO §8.t):
//   ITT-{TYPE}-{SUFFIX}
// TYPE ∈ D F C P U R A O S (design, fabric, catalog, post, user,
// ready-made/rental, dual-used today, accessory, order, shipment).
// SUFFIX is a
// short server-minted alphanumeric; observed 2–8 chars (4829, 1A2B,
// DEMO01). Matching is case-insensitive; parse normalises to uppercase.
const PATTERN = /^ITT-([DFCPUROAS])-([A-Z0-9]{2,8})$/;

function normalise(input: string): string {
  return input.trim().toUpperCase();
}

export function buildFashionId(type: FashionIdType, digits: number | string): FashionId {
  const d = String(digits).padStart(4, '0').slice(0, 4);
  return `ITT-${type}-${d}` as FashionId;
}

export function parseFashionId(
  input: string,
): { type: FashionIdType; suffix: string; id: FashionId } | null {
  const m = normalise(input).match(PATTERN);
  if (!m) return null;
  return {
    type: m[1] as FashionIdType,
    suffix: m[2],
    id: `ITT-${m[1]}-${m[2]}` as FashionId,
  };
}

export function isFashionId(input: string): input is FashionId {
  return PATTERN.test(normalise(input));
}

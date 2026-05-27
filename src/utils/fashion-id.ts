import type { FashionId, FashionIdType } from '@/types/domain';

const PATTERN = /^ITT-([DFCPU])-(\d{4})$/;

export function buildFashionId(type: FashionIdType, digits: number | string): FashionId {
  const d = String(digits).padStart(4, '0').slice(0, 4);
  return `ITT-${type}-${d}` as FashionId;
}

export function parseFashionId(input: string): { type: FashionIdType; digits: string } | null {
  const m = input.trim().match(PATTERN);
  if (!m) return null;
  return { type: m[1] as FashionIdType, digits: m[2] };
}

export function isFashionId(input: string): input is FashionId {
  return PATTERN.test(input.trim());
}

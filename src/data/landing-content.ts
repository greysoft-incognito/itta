// Landing-page presentation fixtures: quick browse categories and marketplace
// sub-category filter options. These are versioned presentation constants, not
// mutable user or marketplace state. Hero carousel slides are admin-managed
// (GET /carousel).

import type { MarketKind } from '@/types/domain';

const SUB_CATEGORIES: Record<MarketKind, string[]> = {
  'ready-made': ['Agbada', 'Senator', 'Gown', 'Kaftan', 'Kids'],
  fabric: ['ankara', 'aso-oke', 'lace', 'guinea', 'silk', 'chiffon', 'denim'],
  accessory: ['Caps', 'Gele', 'Beads', 'Bags', 'Shoes'],
};

export function marketSubCategories(kind: MarketKind | 'all'): string[] {
  if (kind === 'all') {
    return [...SUB_CATEGORIES['ready-made'], ...SUB_CATEGORIES.fabric, ...SUB_CATEGORIES.accessory];
  }
  return SUB_CATEGORIES[kind];
}

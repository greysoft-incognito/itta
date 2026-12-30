import type { RequestFabric } from '@/types/domain';

/** How much of the fabric was picked and in which colour, e.g. "5 × yard · Royal blue". */
export function fabricAmount(fabric: RequestFabric): string {
  return [`${fabric.quantity} × ${fabric.unit ?? 'unit'}`, fabric.variant?.label]
    .filter(Boolean)
    .join(' · ');
}

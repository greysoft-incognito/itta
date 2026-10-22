import { rentalPhases } from '../src/utils/order-phases';
import type { Rental, Shipment } from '../src/types/domain';

const rental = (status: string, extra: Record<string, unknown> = {}): Rental =>
  ({
    id: 'r1',
    fashionId: 'ITT-R-0001',
    itemId: 'i1',
    itemSnapshot: {
      name: 'Bridal gown',
      swatch: '',
      pricePerDay: 7_500,
      deposit: 25_000,
      category: 'bridal',
    },
    clientId: 'c1',
    startDate: '2026-08-20',
    endDate: '2026-08-24',
    rentalFee: 30_000,
    deposit: 25_000,
    total: 55_000,
    status,
    createdAt: '2026-08-18T10:00:00Z',
    ...extra,
  }) as unknown as Rental;

const run = (
  leg: string,
  status: string,
  events: string[],
  proof: Record<string, unknown> = {},
): Shipment =>
  ({
    id: `s-${leg}`,
    fashionId: 'ITT-S-0002',
    leg,
    provider: 'itta-rider',
    status,
    itemSummary: 'Bridal gown',
    pickup: { role: 'seller', id: 'o1', name: 'Owner' },
    dropoff: { role: 'client', id: 'c1', name: 'Renter' },
    riderFee: 1420,
    requestedAt: '2026-08-19T09:00:00Z',
    events: events.map((st, i) => ({ id: `e${i}`, status: st, at: `2026-08-19T1${i}:00:00Z` })),
    ...proof,
  }) as unknown as Shipment;

let ok = true;
const check = (c: boolean, m: string) => {
  if (!c) {
    console.log('  FAIL: ' + m);
    ok = false;
  }
};
const phase = (ps: ReturnType<typeof rentalPhases>, k: string) => ps.find((p) => p.key === k);

function dump(label: string, ps: ReturnType<typeof rentalPhases>) {
  console.log(`\n${label}`);
  for (const p of ps) {
    console.log(`  [${p.state}] ${p.label}`);
    for (const st of p.steps) {
      const ph = st.photos?.length ? `  📷×${st.photos.length}` : '';
      console.log(`      ${st.state.padEnd(9)} ${st.label}${ph}`);
    }
  }
}

// 1. No rider runs — legacy self-declared booking must look exactly as before.
const legacy = rentalPhases(rental('collected', { collectedAt: '2026-08-20T09:00:00Z' }));
dump('1. Legacy (no rider runs)', legacy);
check(
  !!phase(legacy, 'collection')?.steps.some((s) => s.key === 'collected'),
  'legacy must keep its self-declared Collected step',
);

// 2. Rider delivered it, with condition photos at handover.
const withOut = rentalPhases(rental('collected', { collectedAt: '2026-08-20T09:00:00Z' }), {
  shipments: [
    run('rental-out', 'delivered', ['assigned', 'picked-up', 'in-transit', 'delivered'], {
      proofDropoff: { capturedAt: '2026-08-20T09:00:00Z', photos: ['a.jpg', 'b.jpg'] },
    }),
  ],
});
dump('2. Rider delivered, condition photos at handover', withOut);
{
  const steps = phase(withOut, 'collection')!.steps;
  const delivered = steps.find((s) => s.key === 'run-rental-out-delivered');
  check(delivered?.photos?.length === 2, 'BEFORE photos must ride on the handover step');
  check(!steps.some((s) => s.key === 'collected'), 'self-declared Collected must be replaced');
}

// 3. Full round trip + a damage claim: BOTH halves of the evidence present.
const disputed = rentalPhases(
  rental('damage_claimed', {
    collectedAt: '2026-08-20T09:00:00Z',
    returnedAt: '2026-08-24T09:00:00Z',
    damageClaim: {
      amount: 8_000,
      reason: 'Hem torn',
      photoUrls: ['claim.jpg'],
      openedAt: '2026-08-24T12:00:00Z',
    },
  }),
  {
    shipments: [
      run('rental-out', 'delivered', ['assigned', 'picked-up', 'in-transit', 'delivered'], {
        proofDropoff: {
          capturedAt: '2026-08-20T09:00:00Z',
          photos: ['before1.jpg', 'before2.jpg'],
        },
      }),
      run('rental-return', 'delivered', ['assigned', 'picked-up', 'in-transit', 'delivered'], {
        proofPickup: { capturedAt: '2026-08-24T09:00:00Z', photos: ['after1.jpg'] },
      }),
    ],
  },
);
dump('3. Round trip + damage claim', disputed);
{
  const before = phase(disputed, 'collection')!.steps.find(
    (s) => s.key === 'run-rental-out-delivered',
  );
  const after = phase(disputed, 'return')!.steps.find(
    (s) => s.key === 'run-rental-return-collected',
  );
  check(!!before?.photos?.length, 'BEFORE evidence must be on the timeline');
  check(!!after?.photos?.length, 'AFTER evidence must be on the timeline');
  const claimStep = disputed.flatMap((p) => p.steps).find((s) => s.key === 'claim');
  check(
    /condition photos/i.test(claimStep?.note ?? ''),
    'the claim should point the renter at the evidence',
  );
}

console.log(ok ? '\nCHECK: PASS' : '\nCHECK: FAIL');

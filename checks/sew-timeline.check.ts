import { sewJobPhases } from '../src/utils/order-phases';
import type { Order, Shipment } from '../src/types/domain';

const baseOrder = (currentStage: string, reached: string[]): Order =>
  ({
    id: 'o1',
    fashionId: 'ITT-O-0001',
    sewRequestId: 'r1',
    clientId: 'c1',
    providerId: 'p1',
    providerName: 'Tailor',
    tailorAvatarInitials: 'T',
    title: 'Agbada',
    price: 85_000,
    status: 'active',
    currentStage,
    milestones: [
      'request-accepted',
      'fabric-received',
      'cutting-started',
      'sewing-in-progress',
      'delivered',
      'review-rating',
    ].map((stage) => ({
      stage,
      label: stage,
      reachedAt: reached.includes(stage) ? '2026-08-20T10:00:00Z' : undefined,
    })),
    startedAt: '2026-08-01T10:00:00Z',
  }) as unknown as Order;

const shipment = (leg: string, status: string, events: string[]): Shipment =>
  ({
    id: 's1',
    fashionId: 'ITT-S-0001',
    leg,
    provider: 'itta-rider',
    status,
    itemSummary: 'Agbada',
    pickup: { role: 'tailor', id: 't1', name: 'Tailor' },
    dropoff: { role: 'client', id: 'c1', name: 'Client' },
    riderFee: 1220,
    requestedAt: '2026-08-21T09:00:00Z',
    events: events.map((st, i) => ({ id: `e${i}`, status: st, at: `2026-08-21T1${i}:00:00Z` })),
  }) as unknown as Shipment;

function delivery(phases: ReturnType<typeof sewJobPhases>) {
  return phases.find((p) => p.key === 'delivery')!;
}
function show(label: string, phases: ReturnType<typeof sewJobPhases>) {
  const d = delivery(phases);
  console.log(`\n${label}`);
  console.log('  phase state:', d.state);
  for (const st of d.steps) console.log(`    ${st.state.padEnd(9)} ${st.label}`);
}

let ok = true;
function check(cond: boolean, msg: string) {
  if (!cond) {
    console.log('  FAIL: ' + msg);
    ok = false;
  }
}

// 1. Legacy order, no shipments: the fake steps must be GONE.
const legacy = sewJobPhases(
  baseOrder('sewing-in-progress', ['request-accepted', 'fabric-received', 'cutting-started']),
  {},
);
show('1. No shipment (legacy, mid-sew)', legacy);
check(
  !delivery(legacy).steps.some((s) => /dispatch|transit/i.test(s.label)),
  'legacy order must NOT render Dispatched / In transit',
);

// 2. Rider run in transit: real steps, correct states.
const inTransit = sewJobPhases(
  baseOrder('sewing-in-progress', [
    'request-accepted',
    'fabric-received',
    'cutting-started',
    'sewing-in-progress',
  ]),
  {
    shipments: [
      shipment('garment-to-client', 'in-transit', [
        'unassigned',
        'assigned',
        'picked-up',
        'in-transit',
      ]),
    ],
  },
);
show('2. Garment run IN TRANSIT', inTransit);
{
  const steps = delivery(inTransit).steps;
  check(
    steps.find((s) => s.key === 'run-delivery-collected')?.state === 'done',
    'collected should be done',
  );
  check(
    steps.find((s) => s.key === 'run-delivery-transit')?.state === 'current',
    'transit should be current',
  );
  check(
    steps.find((s) => s.key === 'run-delivery-delivered')?.state === 'upcoming',
    'delivered should be upcoming',
  );
  // A step can be legitimately done without its own timestamp — a later
  // event proves it happened even if the backend skipped emitting that one.
  // What must hold: where an event EXISTS, its timestamp is surfaced.
  check(
    steps.filter((s) => s.state === 'done' && s.key.startsWith('run-')).every((s) => !!s.at),
    'run steps backed by an event must surface its timestamp',
  );
}

// 3. Failed run must BLOCK, not sit pretending to be in progress.
const failed = sewJobPhases(
  baseOrder('sewing-in-progress', [
    'request-accepted',
    'fabric-received',
    'cutting-started',
    'sewing-in-progress',
  ]),
  { shipments: [shipment('garment-to-client', 'failed', ['unassigned', 'assigned', 'picked-up'])] },
);
show('3. Garment run FAILED', failed);
check(
  delivery(failed).steps.some((s) => s.state === 'blocked'),
  'a failed run must block',
);

// 4. Fabric run replaces the hint-driven guess in Materials.
const withFabric = sewJobPhases(baseOrder('fabric-received', ['request-accepted']), {
  fabricHandling: 'market-purchase',
  materialsHint: 'in-transit',
  shipments: [
    shipment('fabric-to-tailor', 'in-transit', [
      'unassigned',
      'assigned',
      'picked-up',
      'in-transit',
    ]),
  ],
});
const mats = withFabric.find((p) => p.key === 'materials')!;
console.log('\n4. Materials WITH a real fabric run');
for (const st of mats.steps) console.log(`    ${st.state.padEnd(9)} ${st.label}`);
check(
  !mats.steps.some((s) => s.key === 'fabric-transit'),
  'hint-driven fabric-transit must be replaced by real events',
);
check(
  mats.steps.some((s) => s.key.startsWith('run-fabric-')),
  'real fabric steps must be present',
);

// 5. Payment is secured only once the client has paid.
const paymentStep = (order: Order) =>
  sewJobPhases(order, {})
    .find((p) => p.key === 'request')!
    .steps.find((st) => st.key === 'payment-secured')!;
const unpaid = paymentStep({
  ...baseOrder('request-accepted', ['request-accepted']),
  status: 'pending_payment',
  paidAt: null,
});
const paid = paymentStep({
  ...baseOrder('request-accepted', ['request-accepted']),
  paidAt: '2026-08-02T10:00:00Z',
});
console.log('\n5. Payment step');
console.log(`    unpaid: ${unpaid.state}, paid: ${paid.state} at ${paid.at}`);
check(unpaid.state === 'current', 'an unpaid order must show payment as the current step');
check(paid.state === 'done' && paid.at === '2026-08-02T10:00:00Z', 'payment stamps from paidAt');

// 6. The fabric is ordered only once its marketplace purchase is paid.
const fabricSteps = (fabricOrderStatus?: 'pending_payment' | 'paid' | 'shipped' | 'delivered') =>
  sewJobPhases(
    { ...baseOrder('request-accepted', ['request-accepted']), paidAt: '2026-08-02T10:00:00Z' },
    { fabricHandling: 'market-purchase', fabricOrderStatus },
  )
    .find((p) => p.key === 'materials')!
    .steps.slice(0, 2)
    .map((st) => st.state)
    .join(',');
console.log('\n6. Marketplace fabric');
for (const [status, expected] of [
  [undefined, 'current,upcoming'],
  ['pending_payment', 'current,upcoming'],
  ['paid', 'done,upcoming'],
  ['shipped', 'done,current'],
  ['delivered', 'done,done'],
] as const) {
  console.log(`    ${status ?? 'not ordered'}: ${fabricSteps(status)}`);
  check(fabricSteps(status) === expected, `${status} must read ${expected}`);
}

console.log(ok ? '\nCHECK: PASS' : '\nCHECK: FAIL');

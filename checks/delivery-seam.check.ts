import { sewJobPhases } from '../src/utils/order-phases';
import type { Order, Shipment } from '../src/types/domain';

const order = (): Order =>
  ({
    id: 'o1',
    fashionId: 'ITT-O-1',
    sewRequestId: 'r1',
    clientId: 'c1',
    providerId: 'p1',
    providerName: 'Tailor',
    tailorAvatarInitials: 'T',
    title: 'Agbada',
    price: 85_000,
    status: 'active',
    currentStage: 'sewing-in-progress',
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
      reachedAt: [
        'request-accepted',
        'fabric-received',
        'cutting-started',
        'sewing-in-progress',
      ].includes(stage)
        ? '2026-08-20T10:00:00Z'
        : undefined,
    })),
    startedAt: '2026-08-01T10:00:00Z',
  }) as unknown as Order;

const run = (status: string, events: string[]): Shipment =>
  ({
    id: 's1',
    fashionId: 'ITT-S-1',
    leg: 'garment-to-client',
    provider: 'itta-rider',
    status,
    itemSummary: 'Agbada',
    pickup: { role: 'tailor', id: 't1', name: 'Tailor' },
    dropoff: { role: 'client', id: 'c1', name: 'Client' },
    riderFee: 1220,
    requestedAt: '2026-08-22T09:00:00Z',
    events: events.map((st, i) => ({ id: `e${i}`, status: st, at: `2026-08-22T1${i}:00:00Z` })),
  }) as unknown as Shipment;

let ok = true;
const check = (c: boolean, m: string) => {
  if (!c) {
    console.log('  FAIL: ' + m);
    ok = false;
  }
};

function delivery(shipments: Shipment[] | undefined) {
  return sewJobPhases(order(), shipments ? { shipments } : {}).find((p) => p.key === 'delivery')!;
}

// THE X2 QUESTION: the tailor has requested pickup (draft -> unassigned).
// Does the client see ANY change?
console.log('\n--- A. tailor has NOT yet requested pickup (draft) ---');
const draft = delivery([run('draft', [])]);
for (const s of draft.steps) console.log(`    ${s.state.padEnd(9)} ${s.label}`);

console.log('\n--- B. tailor HAS requested pickup (unassigned) ---');
const unassigned = delivery([run('unassigned', ['unassigned'])]);
for (const s of unassigned.steps) console.log(`    ${s.state.padEnd(9)} ${s.label}`);

const draftSig = draft.steps.map((s) => `${s.key}:${s.state}`).join('|');
const unassignedSig = unassigned.steps.map((s) => `${s.key}:${s.state}`).join('|');
check(
  draftSig !== unassignedSig,
  'requesting pickup must change what the CLIENT sees — otherwise the tailor acts and nothing crosses the seam',
);

console.log('\n--- C. rider accepted (assigned) ---');
const assigned = delivery([run('assigned', ['unassigned', 'assigned'])]);
for (const s of assigned.steps) console.log(`    ${s.state.padEnd(9)} ${s.label}`);
check(
  assigned.steps.some((s) => s.state === 'current' || s.state === 'done'),
  'an accepted run must show progress',
);

console.log(ok ? '\nCHECK: PASS' : '\nCHECK: FAIL');

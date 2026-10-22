import { quoteDelivery, DEFAULT_PRICING, type QuoteInput } from '../src/utils/delivery-pricing';

const naira = (n: number) => '₦' + n.toLocaleString('en-NG');

const cases: { name: string; input: QuoteInput }[] = [
  {
    name: 'Same area, small (2km)',
    input: { leg: 'garment-to-client', distanceKm: 2, size: 'small' },
  },
  {
    name: 'Cross-town, small (8km)',
    input: { leg: 'garment-to-client', distanceKm: 8, size: 'small' },
  },
  {
    name: 'Outskirts, small (18km)',
    input: { leg: 'garment-to-client', distanceKm: 18, size: 'small' },
  },
  {
    name: 'Cross-town, MEDIUM (8km)',
    input: { leg: 'fabric-to-tailor', distanceKm: 8, size: 'medium' },
  },
  {
    name: 'Cross-town, LARGE (8km)',
    input: { leg: 'fabric-to-tailor', distanceKm: 8, size: 'large' },
  },
  { name: 'Zone fallback: same-area', input: { leg: 'garment-to-client', zone: 'same-area' } },
  { name: 'Zone fallback: cross-town', input: { leg: 'garment-to-client', zone: 'cross-town' } },
  { name: 'Zone fallback: outskirts', input: { leg: 'garment-to-client', zone: 'outskirts' } },
  { name: 'No data at all (flat floor)', input: { leg: 'garment-to-client' } },
  {
    name: 'RENTAL round trip, cross-town medium',
    input: { leg: 'rental-out', distanceKm: 8, size: 'medium', roundTrip: true },
  },
  {
    name: 'Very long run (40km) — ceiling?',
    input: { leg: 'garment-to-client', distanceKm: 40, size: 'large' },
  },
];

console.log(
  [
    'SCENARIO'.padEnd(38),
    'km'.padStart(4),
    'rider'.padStart(10),
    'itta'.padStart(9),
    'CUSTOMER'.padStart(10),
    'basis'.padStart(6),
    'runs',
  ].join(' '),
);
console.log('-'.repeat(92));
for (const c of cases) {
  const q = quoteDelivery(c.input, DEFAULT_PRICING);
  console.log(
    [
      c.name.padEnd(38),
      String(q.distanceKm).padStart(4),
      naira(q.riderFee).padStart(10),
      naira(q.platformFee).padStart(9),
      naira(q.shippingFee).padStart(10),
      q.distanceBasis.padStart(6),
      String(q.runs).padStart(4),
    ].join(' '),
  );
}

// Invariants that must hold whatever the rates are.
console.log('\nINVARIANTS');
let ok = true;
for (const c of cases) {
  const q = quoteDelivery(c.input, DEFAULT_PRICING);
  if (q.shippingFee < q.riderFee + q.platformFee) {
    console.log('FAIL customer < rider+itta:', c.name);
    ok = false;
  }
  if (q.riderFee <= 0) {
    console.log('FAIL rider earns nothing:', c.name);
    ok = false;
  }
  if (q.authoritative !== false) {
    console.log('FAIL local quote claims authority:', c.name);
    ok = false;
  }
}
// monotonic in distance
const d = [1, 5, 10, 20, 30].map(
  (km) => quoteDelivery({ leg: 'garment-to-client', distanceKm: km }).riderFee,
);
for (let i = 1; i < d.length; i++)
  if (d[i] < d[i - 1]) {
    console.log('FAIL not monotonic in distance');
    ok = false;
  }
console.log(ok ? '\nCHECK: PASS' : '\nCHECK: FAIL');

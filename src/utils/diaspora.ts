// Diaspora market helpers, shared by the browse page (`/diaspora`), the
// tailor + curator listing forms, the design page and the sew-request flow.
//
// The market is a filtered view of the normal design catalogue: a design shows
// here when its tailor (or a curator) tagged it `diaspora` and gave it a
// season. Prices stay in NGN; shipping abroad is quoted by the tailor on the
// sew request. Contract: itta-api diaspora support, live since 2026-11-17.
import type { Design, DesignSeason, SewRequestShipping } from '@/types/domain';

export const SEASON_OPTIONS: { value: DesignSeason; label: string; hint: string }[] = [
  { value: 'winter', label: 'Winter', hint: 'Warm, layered, heavier fabrics' },
  { value: 'summer', label: 'Summer', hint: 'Light, breathable fabrics' },
  { value: 'all-season', label: 'All-season', hint: 'Works year-round' },
];

export function seasonLabel(season?: DesignSeason | null): string {
  return SEASON_OPTIONS.find((o) => o.value === season)?.label ?? 'All-season';
}

/** Tabs on the browse page. `all` is every diaspora design. */
export type SeasonFilter = 'all' | 'winter' | 'summer';

/**
 * Does a design belong under a season tab? An `all-season` design (or one a
 * tailor tagged for diaspora without picking a season) shows under both.
 */
export function matchesSeason(design: Design, filter: SeasonFilter): boolean {
  if (filter === 'all') return true;
  const season = design.season ?? 'all-season';
  return season === filter || season === 'all-season';
}

/**
 * Keep only designs the server marked for the diaspora market, in the chosen
 * season. `GET /designs` ignores query params it does not know, so until
 * diaspora support ships a `?diaspora=true` request returns the whole catalogue; this
 * filter is what stops the market showing home-market designs in the
 * meantime. Once the server filters, it is a no-op.
 */
export function onlyDiaspora(designs: Design[], filter: SeasonFilter): Design[] {
  return designs.filter((d) => d.diaspora === true && matchesSeason(d, filter));
}

/**
 * Destination countries offered on a diaspora sew request. A short list of
 * where most of the diaspora lives; "Other" lets the client name anywhere
 * else in the notes.
 */
export const DIASPORA_COUNTRIES = [
  'United Kingdom',
  'United States',
  'Canada',
  'Ireland',
  'Germany',
  'France',
  'Netherlands',
  'Italy',
  'United Arab Emirates',
  'Australia',
  'South Africa',
  'Other',
] as const;

/**
 * The line prefixed to a diaspora request's notes. The structured `shipping`
 * field is dropped by the server on a server without diaspora support, so this is how the tailor
 * learns today that the piece is going abroad. Remove once `shipping` is
 * returned on the request.
 */
export function diasporaNoteLine(shipping: SewRequestShipping): string {
  const where = shipping.country === 'Other' ? 'outside Nigeria' : shipping.country;
  return `[Diaspora order] Deliver to ${where}. Please include international shipping in your quote.`;
}

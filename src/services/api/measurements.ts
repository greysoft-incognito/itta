// API service for measurement profiles. Backed by the itta-api `/measurements`
// resource (MeasurementController).

import type { MeasurementProfile, MeasurementZone } from '@/types/domain';

import type { ApiResponse } from '@/services/alova';
import type { ZoneGroup } from '@/data/measurement-zones';
import { alova } from '@/services/alova';

/**
 * Zone-update payload item, one object per body-region category, its
 * zone values grouped inside. The backend treats this grouped object as
 * the unit of truth: EVERY update, a full scan batch or a user editing
 * a single value, merges into the profile's current values client-side
 * and resubmits the WHOLE object in one request:
 *
 *   PATCH /measurements/:id/zones/bulk
 *   { "measurements": [
 *       { "category": "torso", "values": { "neck": 38.2, "shoulder": 44.1 } },
 *       { "category": "arms",  "values": { "sleeve": 61 } }
 *   ] }
 *
 * Values are always centimetres (storage unit).
 */
export interface MeasurementCategoryPayload {
  category: ZoneGroup;
  values: Partial<Record<MeasurementZone, number>>;
}

/**
 * A client's measurements as released to the tailor sewing for them
 * (BACKEND_TODO §8.aa). The tailor never reads `/measurements` — that is
 * self-scoped and would return their OWN body. This comes from the order.
 */
export interface ReleasedMeasurements {
  profileLabel: string | null;
  unit: 'cm' | 'in';
  completion: number;
  /**
   * `snapshot` — the immutable copy taken when the client sent the request, so
   * these are the numbers both sides agreed to. `live` — the client's current
   * default profile, on the bid path where nothing is captured at accept time.
   */
  source: 'snapshot' | 'live';
  capturedAt: string | null;
  zones: { category: ZoneGroup; values: Partial<Record<MeasurementZone, number>> }[];
  /** Zones with no value at all, named so the tailor can chase them. */
  missingZones: { key: MeasurementZone; label: string; category: ZoneGroup }[];
  /** Zones whose number came from the photo estimator rather than a tape. */
  estimatedZones: MeasurementZone[];
  /** How much the estimator trusted each of those — `low` is a real warning. */
  estimatedConfidence: Partial<Record<MeasurementZone, 'high' | 'low'>>;
}

/** Coverage without values, for a tailor still deciding whether to accept. */
export interface MeasurementCoverage {
  profileLabel: string | null;
  completion: number;
  unit: 'cm' | 'in';
  coverage: { category: ZoneGroup; populated: number; total: number }[];
  complete: boolean;
  estimatedCount: number;
}

/** One tailor currently able to read the signed-in client's measurements. */
export interface MeasurementHolder {
  orderId: string;
  orderTitle: string | null;
  orderStatus: string;
  tailorProfileId: string | null;
  tailorName: string | null;
  expiresWhen: string;
  since: string | null;
}

/** What a partner shop may read: derived sizes, or every saved number. */
export type PartnerScope = 'sizes' | 'measurements';

/** A one-time code the client pastes into a partner shop to link it. */
export interface MeasurementLinkCode {
  /** `ITM-XXXX-XXXX`. Returned once: never persist or log it. */
  code: string;
  scopes: PartnerScope[];
  /** ISO, 15 minutes after creation. */
  expiresAt: string;
}

export interface CreateLinkCodeInput {
  scopes: PartnerScope[];
  /** Pin one profile. Omit to follow the client's default profile. */
  measurementId?: string;
}

/** One partner shop currently linked to the signed-in client's measurements. */
export interface MeasurementPartner {
  grantId: string;
  partnerName: string | null;
  scopes: PartnerScope[];
  /** null = follows the default profile. */
  measurementId: string | null;
  since: string | null;
  lastUsedAt: string | null;
  expiresWhen: string;
}

/** Everyone who can currently read the client's measurements. */
export interface MeasurementAccess {
  holders: MeasurementHolder[];
  partners: MeasurementPartner[];
}

/** Gives a profile an empty `values` map when the server sends none. */
function toProfile(profile: MeasurementProfile): MeasurementProfile {
  return { ...profile, values: profile.values ?? {} };
}

export const measurementsApi = {
  list: () =>
    alova.Get<MeasurementProfile[], ApiResponse<MeasurementProfile[]>>('/measurements', {
      hitSource: 'measurements:mutate',
      transform: (res) => (res.data ?? []).map(toProfile),
    }),

  detail: (id: string) =>
    alova.Get<MeasurementProfile, ApiResponse<MeasurementProfile>>(`/measurements/${id}`, {
      hitSource: 'measurements:mutate',
      transform: (res) => toProfile(res.data),
    }),

  create: (label: string, unit: 'cm' | 'in' = 'cm') =>
    alova.Post<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      '/measurements',
      { label, unitPreference: unit },
      { name: 'measurements:mutate', transform: (res) => toProfile(res.data) },
    ),

  rename: (id: string, label: string) =>
    alova.Put<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}`,
      { label },
      { name: 'measurements:mutate', transform: (res) => toProfile(res.data) },
    ),

  remove: (id: string) =>
    alova.Delete<void>(`/measurements/${id}`, undefined, { name: 'measurements:mutate' }),

  // Zone update, full-object resubmission (see MeasurementCategoryPayload
  // above). This is the ONLY zone-write route: callers merge their change
  // (one value or a scan batch) into the profile's complete values map and
  // send everything, grouped per category, in a single request.
  //
  // `estimated` (optional) tags which of the submitted zones are photo
  // estimates awaiting user verification, the backend should persist
  // these per-zone flags on the profile (BACKEND_TODO §8.n) so the
  // "verify" badges follow the account across devices. Older backends
  // simply ignore the extra field.
  updateZones: (
    id: string,
    measurements: MeasurementCategoryPayload[],
    estimated?: Partial<Record<MeasurementZone, 'high' | 'low'>>,
  ) =>
    alova.Patch<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}/zones`,
      estimated && Object.keys(estimated).length ? { measurements, estimated } : { measurements },
      { name: 'measurements:mutate', transform: (res) => toProfile(res.data) },
    ),

  // ─── §8.aa: the release path ────────────────────────────────────────────
  // Authorised by the working relationship, not the role. The server answers
  // only for the tailor on THIS order, and only while it is in progress — so a
  // 403 here is a normal, expected state (order closed), not a bug.

  /** Full profile for the tailor on this order. */
  forOrder: (orderId: string) =>
    alova.Get<ReleasedMeasurements, ApiResponse<ReleasedMeasurements>>(
      `/orders/${orderId}/measurements`,
      { transform: (res) => res.data },
    ),

  /** Coverage only, no values — for a tailor deciding whether to accept. */
  coverageForRequest: (requestId: string) =>
    alova.Get<MeasurementCoverage, ApiResponse<MeasurementCoverage>>(
      `/tailor/inbox/${requestId}/measurements/summary`,
      { transform: (res) => res.data },
    ),

  /** Who currently holds the signed-in client's measurements. */
  access: () =>
    alova.Get<MeasurementAccess, ApiResponse<Partial<MeasurementAccess>>>(
      '/me/measurements/access',
      {
        // Never cached: the page must show a shop the moment it links.
        cacheFor: 0,
        transform: (res) => ({
          holders: res.data?.holders ?? [],
          partners: res.data?.partners ?? [],
        }),
      },
    ),

  // ─── Connect a shop (itta-api docs/PARTNER_API.md) ───────────────────────

  /** Issue a one-time code the client pastes into a partner shop. */
  createLinkCode: (input: CreateLinkCodeInput) =>
    alova.Post<MeasurementLinkCode, ApiResponse<MeasurementLinkCode>>(
      '/measurements/link-codes',
      input,
      { transform: (res) => res.data },
    ),

  /** Disconnect a partner shop. 204, no body. */
  revokePartner: (grantId: string) => alova.Delete<unknown>(`/me/measurement-grants/${grantId}`),

  setUnit: (id: string, unit: 'cm' | 'in') =>
    alova.Put<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}`,
      { unitPreference: unit },
      { name: 'measurements:mutate', transform: (res) => toProfile(res.data) },
    ),

  setDefault: (id: string) =>
    alova.Patch<MeasurementProfile, ApiResponse<MeasurementProfile>>(
      `/measurements/${id}/default`,
      undefined,
      { name: 'measurements:mutate', transform: (res) => toProfile(res.data) },
    ),
};

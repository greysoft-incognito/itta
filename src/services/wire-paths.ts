// Backend route paths used by the tailor surface. The backend still
// serves these endpoints under `/creators` + `/creator` (legacy term);
// the frontend speaks `tailor` everywhere else via wire-adapter.ts,
// and isolates the URL strings here so the legacy term lives in ONE
// file instead of being repeated across every API client.
//
// When the backend renames its routes (BACKEND_TODO §8.j), this file
// is the only place that changes — flip every `/creators` → `/tailors`
// and `/creator/*` → `/tailor/*` here, done.

export const wirePaths = {
  /** GET /creators — paginated tailor list. */
  tailorList: '/creators',

  /** GET /creators/:id — tailor profile by id. */
  tailor: (id: string) => `/creators/${id}`,

  /** GET /creators/handle/:handle — tailor profile by public handle. */
  tailorByHandle: (handle: string) => `/creators/handle/${handle}`,

  /** GET /creators/:id/reviews. */
  tailorReviews: (id: string) => `/creators/${id}/reviews`,

  /** GET /creators/:id/portfolio. */
  tailorPortfolio: (id: string) => `/creators/${id}/portfolio`,

  /** POST/DELETE /creators/:id/follow. */
  tailorFollow: (id: string) => `/creators/${id}/follow`,

  /** POST/DELETE /creators/:id/block. */
  tailorBlock: (id: string) => `/creators/${id}/block`,

  /** GET /creator/inbox — paginated incoming direct sew requests. */
  tailorInbox: '/creator/inbox',

  /** GET/PATCH /creator/inbox/:id — single inbox item. */
  tailorInboxItem: (id: string) => `/creator/inbox/${id}`,

  /** PATCH /creator/inbox/:id/accept | decline | reply. */
  tailorInboxAction: (id: string, action: 'accept' | 'decline' | 'reply') =>
    `/creator/inbox/${id}/${action}`,

  /** GET /me/creator/balance — authed tailor's payout balance. */
  meTailorBalance: '/me/creator/balance',

  /** GET/POST /me/creator/payouts — paginated history + request a withdrawal. */
  meTailorPayouts: '/me/creator/payouts',
};

import type { UserRole } from '@/types/domain';

/**
 * Map a backend activity/notification href (role-agnostic, e.g. `/orders/:id`)
 * to the active role's actual route. The backend can't know which role layout a
 * recipient is viewing, so the frontend resolves it here.
 *
 * Returns `undefined` when there's no detail route for the role (the activity row
 * then renders as non-clickable rather than 404ing).
 */
export function resolveActivityHref(
  href: string | undefined | null,
  role: UserRole | null,
): string | undefined {
  if (!href) return undefined;

  const match = href.match(/^\/([^/]+)\/(.+)$/);
  if (!match) return href.startsWith('/') ? href : undefined;

  const [, type, id] = match;
  switch (type) {
    case 'orders':
      // Clients see the order detail; tailors see it as a job.
      return role === 'tailor' ? `/tailor/jobs/${id}` : `/client/orders/${id}`;
    case 'sew-posts':
      return role === 'tailor' ? `/tailor/sew-posts/${id}` : `/client/posts/${id}`;
    case 'requests':
      // Tailors have a per-request inbox detail. Clients have no detail page
      // for a direct request, but they DO have the list now (the "Direct" tab
      // on My requests) — this used to return undefined and render the row
      // dead, which was the same dead end the list was built to close.
      return role === 'tailor' ? `/tailor/requests/${id}` : '/client/my-requests';
    case 'rentals':
      // `/rentals/:id` is the PUBLIC browse page for an item. A notification
      // about a rental is about the BOOKING, so send each side to their own
      // record instead of a marketing page for the thing they already have.
      if (role === 'seller') return `/seller/rentals/${id}`;
      return `/client/rentals/${id}`;
    case 'shipments':
      // Delivery (§8.z). A rider works from their single active run; there is
      // no per-shipment page for anyone else, so a counterparty notification
      // must carry the ORDER/RENTAL href instead — see §8.z. Returning
      // undefined here renders the row non-clickable rather than 404ing.
      return role === 'rider' ? '/rider/run' : undefined;
    default:
      // Already role-prefixed (/client/* or /tailor/*) from the backend, pass through.
      return href;
  }
}

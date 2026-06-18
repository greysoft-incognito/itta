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
      // Clients see the order detail; creators see it as a job.
      return role === 'creator' ? `/creator/jobs/${id}` : `/client/orders/${id}`;
    case 'sew-posts':
      return role === 'creator' ? `/creator/sew-posts/${id}` : `/client/posts/${id}`;
    case 'requests':
      // Creators have a request inbox detail; clients have no direct-request page.
      return role === 'creator' ? `/creator/requests/${id}` : undefined;
    default:
      // Already role-prefixed (/client/* or /creator/*) from the backend — pass through.
      return href;
  }
}

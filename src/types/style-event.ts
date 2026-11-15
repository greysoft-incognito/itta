// Style Day events: an admin-posted, time-boxed promotion where one or more
// styles are opened at a discount. Tailors opt in to sew a style at the event
// price; clients pick a participating tailor and order it before the event
// ends. Contract: BACKEND_TODO §8.ah. Served from a local stub until then
// (src/services/api/style-events.ts).

/** Visual treatment of the marketplace banner, picked by the admin. */
export type StyleEventTemplate = 'indigo' | 'midnight' | 'gold';

/** Derived from `published` + the schedule; never stored. */
export type StyleEventStatus = 'draft' | 'scheduled' | 'live' | 'ended';

/** A tailor who opted in to sew an event style at the event price. */
export interface StyleEventTailor {
  /** Tailor profile id (what `POST /sew-requests` takes as `providerId`). */
  id: string;
  name: string;
  /** Handle, used to open the sew-request flow (`?tailor=`). */
  username?: string;
  avatarUrl?: string;
  location?: string;
  rating?: number;
  reviewCount?: number;
}

export interface StyleEventStyle {
  id: string;
  /** The catalogue design this style was picked from, when there is one. */
  designId?: string;
  fashionId?: string;
  title: string;
  imageUrl: string;
  /** Normal price in NGN. */
  originalPrice: number;
  /** Discounted price in NGN every participating tailor sews it for. */
  eventPrice: number;
  /** How many tailors have opted in. Shown on the banner. */
  participantCount: number;
  /** Detail payloads only: who opted in. */
  participants?: StyleEventTailor[];
  /** For a signed-in tailor: have they opted in to this style? */
  participating?: boolean;
}

export interface StyleEvent {
  id: string;
  title: string;
  /** One line under the title on the banner. */
  tagline?: string;
  template: StyleEventTemplate;
  /** ISO datetimes. The event is live between them while `published`. */
  startsAt: string;
  endsAt: string;
  /** Admin's switch: an unpublished event is a draft and never shows. */
  published: boolean;
  styles: StyleEventStyle[];
}

/** What the admin editor saves. Ids are assigned server-side when absent. */
export interface StyleEventInput {
  title: string;
  tagline?: string;
  template: StyleEventTemplate;
  startsAt: string;
  endsAt: string;
  published: boolean;
  styles: Array<{
    id?: string;
    designId?: string;
    fashionId?: string;
    title: string;
    imageUrl: string;
    originalPrice: number;
    eventPrice: number;
  }>;
}

/** Sent on `POST /sew-requests` when ordering an event style. */
export interface SewRequestStyleEvent {
  eventId: string;
  styleId: string;
}

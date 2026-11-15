// Style Day events service.
//
// ⚠ STUB. The backend for this does not exist yet (BACKEND_TODO §8.ah), so
// every function here reads and writes a local store in this browser's
// localStorage instead of calling the API. The function names, arguments and
// return shapes are the contract we want from the server: each one names the
// endpoint that should replace it. When the API ships, swap each body for the
// Alova call and delete everything below the "Stub store" line; no page needs
// to change.
//
// What the stub does and does not do:
// - An event an admin posts appears in the marketplace ON THE SAME DEVICE
//   only. Nothing is shared between users or devices.
// - Tailors who join are real: the seed event borrows the app's top tailors
//   (GET /tailors) as its first participants, so ordering from one goes to a
//   real tailor through the normal sew-request endpoint.
// - Prices are not enforced anywhere. The event price travels in the request
//   budget and notes; the server must own it once §8.ah lands.
import { tailorsApi } from '@/services/api/tailors';
import { styleEventStatus } from '@/utils/style-event';
import type {
  StyleEvent,
  StyleEventInput,
  StyleEventStyle,
  StyleEventTailor,
} from '@/types/style-event';
import type { Tailor } from '@/types/domain';
import seedGown from '@/assets/fashion/designs/700028.jpeg';
import seedAgbada from '@/assets/fashion/designs/700013.jpeg';
import seedFlare from '@/assets/fashion/designs/700042.jpeg';

export interface StyleEventStyleDetail {
  event: StyleEvent;
  style: StyleEventStyle;
}

export const styleEventsApi = {
  /**
   * Events that are live right now, each with its styles and participant
   * counts (no participant lists). Drives the marketplace banner.
   * → GET /style-events/live
   */
  async live(): Promise<StyleEvent[]> {
    const state = await load();
    return state.events
      .filter((e) => styleEventStatus(e) === 'live' && e.styles.length > 0)
      .map((e) => publicEvent(e));
  },

  /**
   * One style of an event with its participating tailors. `viewerTailorId`
   * is the signed-in tailor's profile id; the server will read it from the
   * session and set `participating` itself.
   * → GET /style-events/:event/styles/:style
   */
  async style(
    eventId: string,
    styleId: string,
    viewerTailorId?: string,
  ): Promise<StyleEventStyleDetail> {
    const state = await load();
    const event = state.events.find((e) => e.id === eventId);
    const style = event?.styles.find((s) => s.id === styleId);
    if (!event || !style || !event.published) throw new StyleEventNotFound();
    return {
      event: publicEvent(event),
      style: {
        ...style,
        participants: [...(style.participants ?? [])],
        participantCount: style.participants?.length ?? 0,
        participating:
          !!viewerTailorId && !!style.participants?.some((p) => p.id === viewerTailorId),
      },
    };
  },

  /**
   * The signed-in tailor opts in to sew this style at the event price.
   * → POST /style-events/:event/styles/:style/participation
   */
  async join(eventId: string, styleId: string, tailor: StyleEventTailor): Promise<void> {
    const state = await load();
    const style = findLiveStyle(state, eventId, styleId);
    style.participants = [tailor, ...(style.participants ?? []).filter((p) => p.id !== tailor.id)];
    save(state);
  },

  /**
   * The signed-in tailor withdraws from this style.
   * → DELETE /style-events/:event/styles/:style/participation
   */
  async leave(eventId: string, styleId: string, tailorId: string): Promise<void> {
    const state = await load();
    const style = findLiveStyle(state, eventId, styleId);
    style.participants = (style.participants ?? []).filter((p) => p.id !== tailorId);
    save(state);
  },

  // ── Admin ──

  /** Every event, drafts and ended ones included, newest first. → GET /admin/style-events */
  async adminList(): Promise<StyleEvent[]> {
    const state = await load();
    return [...state.events]
      .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime())
      .map((e) => publicEvent(e));
  },

  /** → GET /admin/style-events/:event */
  async adminGet(id: string): Promise<StyleEvent> {
    const state = await load();
    const event = state.events.find((e) => e.id === id);
    if (!event) throw new StyleEventNotFound();
    return publicEvent(event);
  },

  /** → POST /admin/style-events */
  async adminCreate(input: StyleEventInput): Promise<StyleEvent> {
    const state = await load();
    const event: StyleEvent = { id: newId('evt'), ...applyInput(input, []) };
    state.events.unshift(event);
    save(state);
    return publicEvent(event);
  },

  /**
   * Replaces the event. A style kept across the edit (same `id`) keeps its
   * participants; a removed style drops them.
   * → PUT /admin/style-events/:event
   */
  async adminUpdate(id: string, input: StyleEventInput): Promise<StyleEvent> {
    const state = await load();
    const index = state.events.findIndex((e) => e.id === id);
    if (index < 0) throw new StyleEventNotFound();
    const event: StyleEvent = { id, ...applyInput(input, state.events[index]!.styles) };
    state.events[index] = event;
    save(state);
    return publicEvent(event);
  },

  /** → DELETE /admin/style-events/:event */
  async adminRemove(id: string): Promise<void> {
    const state = await load();
    state.events = state.events.filter((e) => e.id !== id);
    save(state);
  },
};

export class StyleEventNotFound extends Error {
  constructor() {
    super('Style event not found');
    this.name = 'StyleEventNotFound';
  }
}

/** Shape a `Tailor` profile into an event participant. */
export function toEventTailor(t: Tailor): StyleEventTailor {
  return {
    id: t.id,
    name: t.name,
    username: t.username,
    avatarUrl: t.avatarUrl,
    location: t.location,
    rating: t.rating,
    reviewCount: t.reviewCount,
  };
}

// ─────────────────────────────── Stub store ───────────────────────────────
// Everything below goes away with the stub.

const STORE_KEY = 'itta.style-events.stub.v1';

interface StubState {
  events: StyleEvent[];
  /** Seed participants have been filled from GET /tailors. */
  hydrated: boolean;
}

let memory: StubState | null = null;

function read(): StubState {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StubState;
      if (Array.isArray(parsed.events)) {
        memory = parsed;
        return memory;
      }
    }
  } catch {
    /* unreadable or blocked storage: fall through to a fresh seed */
  }
  memory = seed();
  save(memory);
  return memory;
}

function save(state: StubState): void {
  memory = state;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: the in-memory copy still serves this session */
  }
}

/** Read the store, filling the seed event's participants once. */
async function load(): Promise<StubState> {
  const state = read();
  if (!state.hydrated) await hydrate(state);
  return state;
}

// How many of the app's top tailors each seed style starts with.
const SEED_COUNTS: Record<string, number> = { 'seed-gown': 9, 'seed-agbada': 6, 'seed-flare': 4 };

async function hydrate(state: StubState): Promise<void> {
  try {
    const res = await tailorsApi.list({ filter: 'top', perPage: 12 });
    const tailors = (res.data ?? []).map(toEventTailor);
    let offset = 0;
    for (const event of state.events) {
      for (const style of event.styles) {
        const want = SEED_COUNTS[style.id];
        if (!want || style.participants?.length) continue;
        // Rotate the starting point so the styles do not all list the same faces first.
        const rotated = [...tailors.slice(offset), ...tailors.slice(0, offset)];
        style.participants = rotated.slice(0, want);
        offset = (offset + 3) % Math.max(1, tailors.length);
      }
    }
    state.hydrated = true;
    save(state);
  } catch {
    /* offline or signed out: show the event with no tailors yet, retry next read */
  }
}

function seed(): StubState {
  const now = Date.now();
  const hour = 3_600_000;
  return {
    hydrated: false,
    events: [
      {
        id: 'seed-style-day',
        title: 'Style Day',
        tagline: 'Three signature looks, one price drop',
        template: 'indigo',
        startsAt: new Date(now - hour).toISOString(),
        endsAt: new Date(now + 54 * hour).toISOString(),
        published: true,
        styles: [
          {
            id: 'seed-gown',
            title: 'Ankara ball gown',
            imageUrl: seedGown,
            originalPrice: 95000,
            eventPrice: 66500,
            participantCount: 0,
            participants: [],
          },
          {
            id: 'seed-agbada',
            title: 'Three-piece agbada',
            imageUrl: seedAgbada,
            originalPrice: 120000,
            eventPrice: 90000,
            participantCount: 0,
            participants: [],
          },
          {
            id: 'seed-flare',
            title: 'Ankara flare dress',
            imageUrl: seedFlare,
            originalPrice: 48000,
            eventPrice: 36000,
            participantCount: 0,
            participants: [],
          },
        ],
      },
    ],
  };
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function applyInput(input: StyleEventInput, previous: StyleEventStyle[]): Omit<StyleEvent, 'id'> {
  return {
    title: input.title.trim(),
    tagline: input.tagline?.trim() || undefined,
    template: input.template,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    published: input.published,
    styles: input.styles.map((s) => {
      const kept = s.id ? previous.find((p) => p.id === s.id) : undefined;
      const participants = kept?.participants ?? [];
      return {
        id: kept?.id ?? newId('sty'),
        designId: s.designId,
        fashionId: s.fashionId,
        title: s.title.trim(),
        imageUrl: s.imageUrl,
        originalPrice: s.originalPrice,
        eventPrice: s.eventPrice,
        participants,
        participantCount: participants.length,
      };
    }),
  };
}

/** List/banner shape: counts only, no participant lists. */
function publicEvent(event: StyleEvent): StyleEvent {
  return {
    ...event,
    styles: event.styles.map(({ participants, ...style }) => ({
      ...style,
      participantCount: participants?.length ?? 0,
    })),
  };
}

function findLiveStyle(state: StubState, eventId: string, styleId: string): StyleEventStyle {
  const event = state.events.find((e) => e.id === eventId);
  const style = event?.styles.find((s) => s.id === styleId);
  if (!event || !style) throw new StyleEventNotFound();
  if (styleEventStatus(event) !== 'live') throw new Error('This event is not open right now.');
  return style;
}

// Wire-format adapter — translates between the backend's legacy `creator*`
// vocabulary and the frontend's `tailor*` vocabulary at the network
// boundary. The frontend codebase reads + writes "tailor" everywhere; this
// adapter renames keys + values on the way in (response) and on the way
// out (request body) so the backend keeps seeing "creator".
//
// Once the backend ships its own rename window (BACKEND_TODO §8.j), the
// inbound transform can be no-op'd and eventually deleted; the outbound
// transform stays one release longer for forward-compat, then goes too.

// ─── Key renames ───────────────────────────────────────────────────────
// Pure rename: same value, different key name. Applied recursively on
// objects + arrays. Order matters for prefix collisions — `creatorAvatar`
// must be tried BEFORE `creator` so e.g. `creatorAvatarUrl` doesn't
// half-match. We use exact-key lookup against the map so prefix issues
// don't apply here.

const INBOUND_KEY_MAP: Record<string, string> = {
  creator: 'tailor',
  creators: 'tailors',
  creatorId: 'tailorId',
  creatorName: 'tailorName',
  creatorAvatar: 'tailorAvatar',
  creatorAvatarUrl: 'tailorAvatarUrl',
  creatorAvatarSwatch: 'tailorAvatarSwatch',
  creatorAvatarInitials: 'tailorAvatarInitials',
  creatorUsername: 'tailorUsername',
  creatorRating: 'tailorRating',
  creatorProSubscriber: 'tailorProSubscriber',
  creatorType: 'tailorType',
  creatorReply: 'tailorReply',
  shipToCreatorId: 'shipToTailorId',
};

const OUTBOUND_KEY_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(INBOUND_KEY_MAP).map(([k, v]) => [v, k]),
);

// ─── Value renames ─────────────────────────────────────────────────────
// String values used as discriminators on the wire (role enum, activity
// kind enum, plan slug, etc.). Same recursive walk, same boundary.

const INBOUND_VALUE_MAP: Record<string, string> = {
  creator: 'tailor',
  'creator-followed': 'tailor-followed',
  'creator-viewed': 'tailor-viewed',
  'creator-sources': 'tailor-sources',
  creator_pro: 'tailor_pro',
};

const OUTBOUND_VALUE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(INBOUND_VALUE_MAP).map(([k, v]) => [v, k]),
);

function transform(
  value: unknown,
  keyMap: Record<string, string>,
  valueMap: Record<string, string>,
): unknown {
  if (typeof value === 'string') {
    return valueMap[value] ?? value;
  }
  if (Array.isArray(value)) {
    return value.map((v) => transform(v, keyMap, valueMap));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>)) {
      const newKey = keyMap[k] ?? k;
      out[newKey] = transform((value as Record<string, unknown>)[k], keyMap, valueMap);
    }
    return out;
  }
  return value;
}

/** Apply on every incoming response body before the rest of the app sees it. */
export function tailorize<T>(value: T): T {
  return transform(value, INBOUND_KEY_MAP, INBOUND_VALUE_MAP) as T;
}

/** Apply on every outgoing request body before the network. */
export function untailorize<T>(value: T): T {
  return transform(value, OUTBOUND_KEY_MAP, OUTBOUND_VALUE_MAP) as T;
}

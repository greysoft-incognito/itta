// Content-gender preference filtering. A Client picks 'female' / 'male' / 'all'
// in /settings/profile, and feed projections (designs, market products, etc.)
// drop items tagged for the other audience. Items left untagged (or tagged
// 'unisex') always show, regardless of preference.
import type { ContentGenderPref, Gender, TargetGender } from '@/types/domain';

/** True when a single item matches the Client's preference. */
export function matchesContentPref(
  target: TargetGender | undefined,
  pref: ContentGenderPref | undefined,
): boolean {
  if (!pref || pref === 'all') return true;
  if (!target || target === 'unisex') return true;
  return target === pref;
}

/** Filter a feed list by the Client's content preference. */
export function filterByContentPref<T extends { targetGender?: TargetGender }>(
  items: T[],
  pref: ContentGenderPref | undefined,
): T[] {
  if (!pref || pref === 'all') return items;
  return items.filter((it) => matchesContentPref(it.targetGender, pref));
}

/** Human-readable label for the preference value. */
export function contentPrefLabel(pref: ContentGenderPref): string {
  if (pref === 'female') return "Women's";
  if (pref === 'male') return "Men's";
  return 'All';
}

/**
 * Default `targetGender` chip when the signed-in user starts creating a
 * design / post / market product. Mirrors the user's own gender so the
 * common case (people making things for themselves) needs zero clicks.
 * 'other' has no opposite, so we fall back to 'unisex'.
 */
export function defaultTargetGender(userGender: Gender | undefined): TargetGender {
  if (userGender === 'female') return 'female';
  if (userGender === 'male') return 'male';
  return 'unisex';
}

/**
 * Map a "show all genders" toggle into the `contentGender` value the feed
 * filters use. Off = bias to the user's own gender; on = no bias.
 */
export function contentPrefFromToggle(
  showAll: boolean,
  userGender: Gender | undefined,
): ContentGenderPref {
  if (showAll) return 'all';
  if (userGender === 'female') return 'female';
  if (userGender === 'male') return 'male';
  return 'all';
}

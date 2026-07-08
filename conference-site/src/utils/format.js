/* Formatting helpers shared by the admin panel. */

/**
 * Render a Firestore Timestamp (or Date, or ISO string) as a compact local
 * datetime. Handles the brief window where a just-written doc has no server
 * timestamp resolved yet (serverTimestamp() reads back null).
 */
export function formatTimestamp(ts) {
  if (!ts) return '-';
  let d;
  if (typeof ts.toDate === 'function') d = ts.toDate();
  else if (ts instanceof Date) d = ts;
  else d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Same source date, ISO-ish for CSV (sortable, unambiguous). */
export function formatTimestampISO(ts) {
  if (!ts) return '';
  let d;
  if (typeof ts.toDate === 'function') d = ts.toDate();
  else if (ts instanceof Date) d = ts;
  else d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString();
}

import { Money } from '@toneflix/money';

// One money engine for the whole app, currency + symbol + grouping live here, so
// no view constructs `₦…` by hand. Amounts are whole naira.
Money.setDefaultCurrency('NGN');

export function formatNaira(amount: number, opts: { compact?: boolean } = {}): string {
  const value = Number(amount ?? 0);

  return opts.compact ? Money.compact(value) : Money.whole(value);
}

/**
 * Split the formatted naira string into its currency prefix and numeric tail
 * so the UI can render them at different sizes (e.g. small "NGN" + large
 * "12,345" on a product card). The split is the first digit, works for both
 * "NGN12,345" and "₦12,345" outputs from the money lib.
 */
export function formatNairaParts(
  amount: number,
  opts: { compact?: boolean } = {},
): { symbol: string; amount: string } {
  const formatted = formatNaira(amount, opts);
  const firstDigit = formatted.search(/\d/);
  if (firstDigit <= 0) return { symbol: '', amount: formatted };
  return {
    symbol: formatted.slice(0, firstDigit).trim(),
    amount: formatted.slice(firstDigit),
  };
}

export function formatBudgetRange(min?: number, max?: number): string {
  if (min == null && max == null) return 'Open bid';
  if (min != null && max != null)
    return `${formatNaira(min, { compact: true })}–${formatNaira(max, { compact: true })}`;
  return formatNaira((min ?? max)!, { compact: true });
}

export function formatTimeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffSec = Math.max(0, (now - then) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = diffSec / 60;
  if (diffMin < 60) return `${Math.floor(diffMin)} min ago`;
  const diffHr = diffMin / 60;
  if (diffHr < 24) return `${Math.floor(diffHr)} hour${Math.floor(diffHr) === 1 ? '' : 's'} ago`;
  const diffDay = diffHr / 24;
  if (diffDay < 7) {
    const days = Math.floor(diffDay);
    return days === 1 ? 'Yesterday' : `${days} days ago`;
  }
  return new Date(iso).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
}

/** Compact engagement count for stat rows: 986 → "986", 12400 → "12.4k". */
export function formatCount(n: number): string {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
    .format(Number(n ?? 0))
    .toLowerCase();
}

export function initialsOf(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0]!;
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  return (first[0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

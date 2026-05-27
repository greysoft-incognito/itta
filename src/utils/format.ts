const NAIRA = '₦';

export function formatNaira(amount: number, opts: { compact?: boolean } = {}): string {
  if (opts.compact) {
    if (amount >= 1_000_000)
      return `${NAIRA}${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (amount >= 1_000) return `${NAIRA}${(amount / 1_000).toFixed(0)}K`;
    return `${NAIRA}${amount}`;
  }
  return `${NAIRA}${amount.toLocaleString('en-NG')}`;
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

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0]!;
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  return (first[0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

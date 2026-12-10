import type { AdminMetricFormat, AdminMetricHistory } from '@/services/api/admin';
import { formatCount, formatNaira } from '@/utils/format';

/** Formats dashboard metric values and bucket dates for labels, tiles and tooltips. */
export class MetricFormatter {
  constructor(private readonly format: AdminMetricFormat) {}

  /** Full value, e.g. for a tile headline or tooltip. */
  full(value: number): string {
    if (this.format === 'naira') return formatNaira(value);
    if (this.format === 'rating') return value ? value.toFixed(2) : '–';

    return Number(value ?? 0).toLocaleString('en-NG');
  }

  /** Short value for axis ticks. */
  compact(value: number): string {
    if (this.format === 'naira') return formatNaira(value, { compact: true });
    if (this.format === 'rating') return value.toFixed(1);

    return formatCount(value);
  }

  /** Percentage change against the previous window; null when there is no base. */
  static change(total: number, previous: number): number | null {
    if (!previous) return null;

    return ((total - previous) / previous) * 100;
  }

  /** Bucket date label for the range's unit. */
  static bucket(date: string, unit: AdminMetricHistory['unit'], long = false): string {
    const value = new Date(`${date}T00:00:00`);

    if (unit === 'month') {
      return value.toLocaleDateString('en-NG', {
        month: 'short',
        year: long ? 'numeric' : '2-digit',
      });
    }

    const day = value.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });

    return unit === 'week' && long ? `Week of ${day}` : day;
  }
}

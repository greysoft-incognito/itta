// Pure helpers for Style Day events (status, discount, countdown parts).
import type { StyleEvent, StyleEventStatus, StyleEventStyle } from '@/types/style-event';

export function styleEventStatus(event: StyleEvent, now = Date.now()): StyleEventStatus {
  if (!event.published) return 'draft';
  if (new Date(event.endsAt).getTime() <= now) return 'ended';
  if (new Date(event.startsAt).getTime() > now) return 'scheduled';
  return 'live';
}

/** Whole-number percentage off, e.g. 30 for ₦70,000 down from ₦100,000. */
export function discountPercent(style: Pick<StyleEventStyle, 'originalPrice' | 'eventPrice'>) {
  if (!style.originalPrice || style.eventPrice >= style.originalPrice) return 0;
  return Math.round((1 - style.eventPrice / style.originalPrice) * 100);
}

/** Event price for a percentage off, rounded to the nearest ₦100. */
export function priceAfterDiscount(originalPrice: number, percent: number): number {
  const clamped = Math.min(95, Math.max(0, percent));
  return Math.max(0, Math.round((originalPrice * (100 - clamped)) / 100 / 100) * 100);
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ended: boolean;
}

export function countdownParts(endIso: string, now = Date.now()): CountdownParts {
  const ms = new Date(endIso).getTime() - now;
  if (!(ms > 0)) return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    ended: false,
  };
}

export function tailorCountLabel(count: number): string {
  if (count <= 0) return 'Be the first tailor to join';
  return `${count} tailor${count === 1 ? '' : 's'} participating`;
}

/** The line a Style Day order puts at the top of the request notes. */
export function styleDayNoteLine(eventTitle: string, styleTitle: string, price: string): string {
  return `[${eventTitle}] ${styleTitle} at the event price of ${price}.`;
}

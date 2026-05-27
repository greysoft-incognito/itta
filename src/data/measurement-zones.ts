// Zone metadata for the measurement mannequin. Values stored internally in cm.
// Position coordinates target the 160×380 SVG viewBox used by MannequinSvg.

import type { MeasurementZone } from '@/types/domain';

export interface ZoneMeta {
  zone: MeasurementZone;
  label: string;
  short: string;
  sub: string;
  guide: string;
  // SVG dot position in the 160×380 viewBox
  x: number;
  y: number;
  // Accepted range in cm — used to validate input
  minCm: number;
  maxCm: number;
}

export const ZONES: ZoneMeta[] = [
  {
    zone: 'shoulder',
    label: 'Shoulder width',
    short: 'Shoulder',
    sub: 'Across the back',
    guide:
      'Stand straight with arms relaxed. Measure from the edge of one shoulder, across the back, to the edge of the other shoulder.',
    x: 80,
    y: 84,
    minCm: 30,
    maxCm: 65,
  },
  {
    zone: 'bust',
    label: 'Bust / chest',
    short: 'Bust',
    sub: 'Fullest part of chest',
    guide:
      'Wrap the tape around the fullest part of your bust/chest, keeping the tape parallel to the floor.',
    x: 80,
    y: 108,
    minCm: 60,
    maxCm: 160,
  },
  {
    zone: 'waist',
    label: 'Waist',
    short: 'Waist',
    sub: 'Narrowest part of torso',
    guide:
      'Find the narrowest part of your waist (usually just above the navel). Wrap the tape comfortably — not tight.',
    x: 80,
    y: 146,
    minCm: 50,
    maxCm: 160,
  },
  {
    zone: 'hip',
    label: 'Hip',
    short: 'Hip',
    sub: 'Fullest part of hips',
    guide:
      'Stand with feet together. Wrap the tape around the fullest part of your hips, parallel to the floor.',
    x: 80,
    y: 186,
    minCm: 70,
    maxCm: 180,
  },
  {
    zone: 'sleeve',
    label: 'Sleeve length',
    short: 'Sleeve',
    sub: 'Shoulder to wrist',
    guide:
      'Arm slightly bent. Measure from the edge of your shoulder, over the elbow, down to the wrist bone.',
    x: 28,
    y: 160,
    minCm: 40,
    maxCm: 90,
  },
  {
    zone: 'inseam',
    label: 'Inseam',
    short: 'Inseam',
    sub: 'Crotch to ankle',
    guide:
      'Stand straight. Measure from the inner crotch straight down to your ankle bone.',
    x: 80,
    y: 295,
    minCm: 50,
    maxCm: 110,
  },
];

export const ZONE_BY_KEY: Record<MeasurementZone, ZoneMeta> = ZONES.reduce(
  (acc, z) => ({ ...acc, [z.zone]: z }),
  {} as Record<MeasurementZone, ZoneMeta>,
);

export function cmToIn(cm: number): number {
  return cm / 2.54;
}
export function inToCm(inches: number): number {
  return inches * 2.54;
}
export function formatLength(cm: number, unit: 'cm' | 'in'): string {
  if (unit === 'in') return `${cmToIn(cm).toFixed(1)}″`;
  return `${cm.toFixed(1)} cm`;
}

// Zone metadata for the measurement profile. Values stored internally in cm.
// Grouped by body region so the edit page can render a sectioned list
// (Torso / Arms / Legs / Head). Guides use standard tailoring terminology
// so a tailor reading the saved profile knows exactly what was measured.

import type { MeasurementZone } from '@/types/domain';

export type ZoneGroup = 'torso' | 'arms' | 'legs' | 'head';

export interface ZoneMeta {
  zone: MeasurementZone;
  group: ZoneGroup;
  label: string;
  short: string;
  sub: string;
  guide: string;
  // Accepted range in cm — drives input validation.
  minCm: number;
  maxCm: number;
}

export const ZONE_GROUP_LABELS: Record<ZoneGroup, string> = {
  torso: 'Torso',
  arms: 'Arms & hands',
  legs: 'Legs & feet',
  head: 'Head',
};

export const ZONES: ZoneMeta[] = [
  // ─── Torso ──────────────────────────────────────────────────────────
  {
    zone: 'neck',
    group: 'torso',
    label: 'Neck',
    short: 'Neck',
    sub: 'Around the base',
    guide:
      'Wrap the tape around the base of the neck where a collar would sit. Keep one finger under the tape for ease.',
    minCm: 25,
    maxCm: 55,
  },
  {
    zone: 'shoulder',
    group: 'torso',
    label: 'Shoulder width',
    short: 'Shoulder',
    sub: 'Across the back',
    guide:
      'Stand straight with arms relaxed. Measure from the outer edge of one shoulder, across the back, to the outer edge of the other.',
    minCm: 30,
    maxCm: 65,
  },
  {
    zone: 'across-chest',
    group: 'torso',
    label: 'Across chest',
    short: 'Across chest',
    sub: 'Armpit to armpit, front',
    guide:
      'Across the front of the chest from one armpit crease to the other. Keep tape flat and parallel to the floor.',
    minCm: 25,
    maxCm: 60,
  },
  {
    zone: 'across-back',
    group: 'torso',
    label: 'Across back',
    short: 'Across back',
    sub: 'Armpit to armpit, back',
    guide:
      'Across the back of the shoulders from one armpit crease to the other, keeping the tape flat and level.',
    minCm: 25,
    maxCm: 60,
  },
  {
    zone: 'bust',
    group: 'torso',
    label: 'Bust / chest',
    short: 'Bust',
    sub: 'Fullest part of chest',
    guide:
      'Wrap the tape around the fullest part of the bust / chest, keeping it parallel to the floor and snug but not tight.',
    minCm: 60,
    maxCm: 160,
  },
  {
    zone: 'underbust',
    group: 'torso',
    label: 'Underbust',
    short: 'Underbust',
    sub: 'Just under the bust',
    guide:
      'Around the rib cage immediately under the bust. Useful for women’s shapewear and structured bodices.',
    minCm: 50,
    maxCm: 140,
  },
  {
    zone: 'waist',
    group: 'torso',
    label: 'Natural waist',
    short: 'Waist',
    sub: 'Narrowest part of torso',
    guide:
      'Find the narrowest part of the waist (usually just above the navel). Wrap the tape comfortably, parallel to the floor.',
    minCm: 50,
    maxCm: 160,
  },
  {
    zone: 'hip',
    group: 'torso',
    label: 'Hip',
    short: 'Hip',
    sub: 'Fullest part of hips',
    guide:
      'Stand with feet together. Wrap around the fullest part of the hips and seat, parallel to the floor.',
    minCm: 70,
    maxCm: 180,
  },
  {
    zone: 'back-length',
    group: 'torso',
    label: 'Back length',
    short: 'Back len.',
    sub: 'Nape to waist',
    guide:
      'From the prominent bone at the base of the neck (nape) straight down the spine to the natural waist.',
    minCm: 30,
    maxCm: 65,
  },
  {
    zone: 'front-length',
    group: 'torso',
    label: 'Front length',
    short: 'Front len.',
    sub: 'Shoulder to waist (front)',
    guide:
      'From the top of the shoulder near the neck, down over the bust / chest apex, to the natural waist.',
    minCm: 30,
    maxCm: 65,
  },

  // ─── Arms & hands ──────────────────────────────────────────────────
  {
    zone: 'sleeve',
    group: 'arms',
    label: 'Sleeve length',
    short: 'Sleeve',
    sub: 'Shoulder to wrist',
    guide:
      'Arm slightly bent. Measure from the outer edge of the shoulder, over the elbow, down to the wrist bone.',
    minCm: 40,
    maxCm: 95,
  },
  {
    zone: 'upper-arm',
    group: 'arms',
    label: 'Upper arm (bicep)',
    short: 'Upper arm',
    sub: 'Around the bicep',
    guide:
      'Around the widest part of the upper arm with the arm relaxed at the side. Don’t flex.',
    minCm: 18,
    maxCm: 60,
  },
  {
    zone: 'forearm',
    group: 'arms',
    label: 'Forearm',
    short: 'Forearm',
    sub: 'Around widest part',
    guide:
      'Around the widest part of the forearm (just below the elbow), arm relaxed.',
    minCm: 18,
    maxCm: 45,
  },
  {
    zone: 'wrist',
    group: 'arms',
    label: 'Wrist',
    short: 'Wrist',
    sub: 'Just past the wrist bone',
    guide:
      'Around the wrist, snug against the wrist bone. Where a watch or cuff would sit.',
    minCm: 12,
    maxCm: 28,
  },
  {
    zone: 'hand-length',
    group: 'arms',
    label: 'Hand length',
    short: 'Hand len.',
    sub: 'Wrist crease to fingertip',
    guide:
      'With fingers straight, measure from the inner wrist crease to the tip of the middle finger.',
    minCm: 14,
    maxCm: 25,
  },
  {
    zone: 'hand-circumference',
    group: 'arms',
    label: 'Hand circumference',
    short: 'Hand circ.',
    sub: 'Around the knuckles',
    guide:
      'Around the knuckles with the hand flat (no thumb). Used for glove + cuff sizing.',
    minCm: 15,
    maxCm: 30,
  },

  // ─── Legs & feet ───────────────────────────────────────────────────
  {
    zone: 'outseam',
    group: 'legs',
    label: 'Outseam',
    short: 'Outseam',
    sub: 'Waist to ankle (outside)',
    guide:
      'Stand straight. From the natural waist down the outside of the leg to the ankle bone.',
    minCm: 70,
    maxCm: 130,
  },
  {
    zone: 'inseam',
    group: 'legs',
    label: 'Inseam',
    short: 'Inseam',
    sub: 'Crotch to ankle (inside)',
    guide:
      'From the inner crotch straight down the inside of the leg to the ankle bone.',
    minCm: 50,
    maxCm: 110,
  },
  {
    zone: 'rise',
    group: 'legs',
    label: 'Rise',
    short: 'Rise',
    sub: 'Waist to crotch (sitting)',
    guide:
      'Sit on a flat chair. From the natural waist straight down the side to the seat surface.',
    minCm: 20,
    maxCm: 50,
  },
  {
    zone: 'thigh',
    group: 'legs',
    label: 'Thigh',
    short: 'Thigh',
    sub: 'Fullest part of thigh',
    guide:
      'Around the fullest part of the thigh (just below the crotch), standing relaxed.',
    minCm: 35,
    maxCm: 90,
  },
  {
    zone: 'knee',
    group: 'legs',
    label: 'Knee',
    short: 'Knee',
    sub: 'Around the kneecap',
    guide:
      'Around the kneecap with the leg straight and relaxed.',
    minCm: 28,
    maxCm: 60,
  },
  {
    zone: 'lower-leg-length',
    group: 'legs',
    label: 'Lower-leg length',
    short: 'Lower leg',
    sub: 'Knee to ankle',
    guide:
      'From the centre of the kneecap straight down to the ankle bone, leg straight.',
    minCm: 30,
    maxCm: 60,
  },
  {
    zone: 'calf',
    group: 'legs',
    label: 'Calf',
    short: 'Calf',
    sub: 'Around widest part',
    guide:
      'Around the widest part of the calf muscle, leg relaxed and weight on both feet.',
    minCm: 25,
    maxCm: 60,
  },
  {
    zone: 'ankle',
    group: 'legs',
    label: 'Ankle',
    short: 'Ankle',
    sub: 'Above the ankle bone',
    guide:
      'Around the narrowest part of the ankle, just above the ankle bone.',
    minCm: 18,
    maxCm: 40,
  },
  {
    zone: 'foot-length',
    group: 'legs',
    label: 'Foot length',
    short: 'Foot len.',
    sub: 'Heel to longest toe',
    guide:
      'Stand on a piece of paper, heel against a wall. Mark the tip of the longest toe; measure heel-to-mark.',
    minCm: 18,
    maxCm: 32,
  },

  // ─── Head ───────────────────────────────────────────────────────────
  {
    zone: 'head-circumference',
    group: 'head',
    label: 'Head circumference',
    short: 'Head',
    sub: 'Around forehead',
    guide:
      'Wrap the tape around the head just above the eyebrows and around the widest part at the back. Sets cap / gele sizing.',
    minCm: 45,
    maxCm: 70,
  },
];

export const ZONE_BY_KEY: Record<MeasurementZone, ZoneMeta> = ZONES.reduce(
  (acc, z) => ({ ...acc, [z.zone]: z }),
  {} as Record<MeasurementZone, ZoneMeta>,
);

/** Zones grouped + ordered for the edit-page sectioned list. */
export const ZONES_BY_GROUP: { group: ZoneGroup; label: string; zones: ZoneMeta[] }[] = (
  ['torso', 'arms', 'legs', 'head'] as ZoneGroup[]
).map((group) => ({
  group,
  label: ZONE_GROUP_LABELS[group],
  zones: ZONES.filter((z) => z.group === group),
}));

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

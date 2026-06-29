// Deterministic mock estimator used in the scaffold phase. Derives a
// plausible measurement set entirely from the user's height — the ratios
// are anthropometric averages (Drillis & Contini body-segment percentages
// + standard tailoring proportions) so a 170cm user gets numbers close
// to what a real human at 170cm would carry. Photo is ignored.
//
// Replace with the MediaPipe implementation in `mediapipe.ts` once Phase
// 1 inference lands; the contract is identical so the swap is a one-line
// change in `index.ts`.

import type { MeasurementZone } from '@/types/domain';
import type {
  EstimateConfidence,
  EstimatorInput,
  EstimatorProgressFn,
  MeasurementEstimate,
  MeasurementProvider,
} from './types';

/** Anthropometric proportions (fraction of standing height). Sourced
 *  from standard human-body-segment data — close enough for a scaffold
 *  that gives the user something believable to verify. */
const RATIOS: Record<MeasurementZone, number | undefined> = {
  // Torso (girths + lengths)
  neck: 0.21, // neck circumference
  shoulder: 0.259, // shoulder-to-shoulder width
  bust: 0.518, // chest circumference
  underbust: 0.475,
  waist: 0.453,
  hip: 0.532,
  'across-chest': 0.218,
  'across-back': 0.235,
  'back-length': 0.265,
  'front-length': 0.247,

  // Arms & hands
  sleeve: 0.328, // shoulder to wrist
  'upper-arm': 0.182, // bicep circumference
  forearm: 0.165,
  wrist: 0.102,
  'hand-length': 0.108,
  'hand-circumference': 0.121,

  // Legs & feet
  inseam: 0.448,
  outseam: 0.612,
  rise: 0.165,
  thigh: 0.318,
  knee: 0.225,
  'lower-leg-length': 0.245,
  calf: 0.212,
  ankle: 0.135,
  'foot-length': 0.152,

  // Head
  'head-circumference': 0.335,
};

/** Zones we mark `'low'` confidence because the estimate is structurally
 *  shakier from a single front-on photo: circumferences derived from a
 *  width-only silhouette, plus hand metrics that need close-up framing
 *  the real pipeline won't have. */
const LOW_CONFIDENCE_ZONES = new Set<MeasurementZone>([
  'neck',
  'bust',
  'underbust',
  'waist',
  'hip',
  'upper-arm',
  'forearm',
  'thigh',
  'calf',
  'hand-circumference',
  'hand-length',
  'foot-length',
]);

function round1(cm: number): number {
  return Math.round(cm * 10) / 10;
}

export function createMockProvider(): MeasurementProvider {
  return {
    name: 'mock-anthropometric',
    async estimateMeasurements(
      _image: EstimatorInput,
      heightCm: number,
      onProgress?: EstimatorProgressFn,
    ): Promise<MeasurementEstimate> {
      // Cheap delay so the scaffold UX feels like inference is doing
      // something — same shape callers will see once MediaPipe replaces
      // this. Easy to remove when the real model lands.
      await new Promise((r) => setTimeout(r, 900));
      onProgress?.({ stage: 'pose-done' });

      const measurements: Partial<Record<MeasurementZone, number>> = {};
      const confidence: Partial<Record<MeasurementZone, EstimateConfidence>> = {};

      for (const [zone, ratio] of Object.entries(RATIOS) as [
        MeasurementZone,
        number | undefined,
      ][]) {
        if (ratio == null) continue;
        measurements[zone] = round1(heightCm * ratio);
        confidence[zone] = LOW_CONFIDENCE_ZONES.has(zone) ? 'low' : 'high';
      }

      onProgress?.({ stage: 'measurements-done' });
      return { measurements, confidence };
    },
  };
}

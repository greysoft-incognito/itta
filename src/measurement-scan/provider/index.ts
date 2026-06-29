// Single source of truth for which provider is active. The capture flow
// imports `getProvider()` and never picks an implementation by name —
// the entire UI / store / route is decoupled from the engine room.
//
// Phase 1.0 shipped the deterministic mock that ignored the photo.
// Phase 1.1 (now) uses MediaPipe Tasks Vision in-browser: pose
// landmarks + segmentation mask, all on-device. See FUTURE_PLAN.md
// for the Phase 2 path (server-side SMPL-X precision tier).

import { createMediaPipeProvider } from './mediapipe';
import type { MeasurementProvider } from './types';

let active: MeasurementProvider | null = null;

export function getProvider(): MeasurementProvider {
  if (!active) active = createMediaPipeProvider();
  return active;
}

export type {
  MeasurementProvider,
  MeasurementEstimate,
  EstimatorInput,
  EstimateConfidence,
  EstimatorProgress,
  EstimatorProgressFn,
} from './types';

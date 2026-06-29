// Single source of truth for which provider is active. The capture flow
// imports `getProvider()` and never picks an implementation by name —
// when MediaPipe lands (or a server-side provider replaces it), only
// this file changes.

import type { MeasurementProvider } from './types';
import { createMockProvider } from './mock';

let active: MeasurementProvider | null = null;

export function getProvider(): MeasurementProvider {
  if (!active) active = createMockProvider();
  return active;
}

export type {
  MeasurementProvider,
  MeasurementEstimate,
  EstimatorInput,
  EstimateConfidence,
} from './types';

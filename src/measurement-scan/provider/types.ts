// Public contract for any photo-based measurement estimator. The UI calls
// `estimateMeasurements(image, heightCm)` and never knows or cares whether
// the work happens in-browser (Phase 1: MediaPipe + segmentation) or on a
// remote server (Phase 2: SMPL-X / FastAPI). Swap one provider for another
// without touching the capture / review pages.
//
// All values use the existing MeasurementZone keys verbatim — see
// `src/data/measurement-zones.ts`. The estimator does not invent new
// fields; if a zone can't be derived it's simply absent from the result.

import type { MeasurementZone } from '@/types/domain';

export type EstimateConfidence = 'high' | 'low';

export interface MeasurementEstimate {
  /** Per-zone estimates in centimetres. Zones the estimator can't derive
   *  are absent — the caller treats them as "still needs manual entry". */
  measurements: Partial<Record<MeasurementZone, number>>;
  /** Per-zone confidence flag. `'low'` zones render with a "verify" hint
   *  in the review surface and badge differently in the edit list. */
  confidence: Partial<Record<MeasurementZone, EstimateConfidence>>;
  /** Optional segmentation mask as a transparent-on-opaque PNG data URL.
   *  The UI uses this to clip the scan overlay to the person silhouette
   *  ("chromakey" affordance) and to surface a "scan complete" visual
   *  on the review screen. Providers that don't run segmentation can
   *  omit this. */
  maskDataUrl?: string;
  /** Edge-only version of the mask — a thin ring tracing the body's
   *  outline, with the interior transparent. The UI uses this to clip
   *  a moving highlight to the silhouette's perimeter so the persistent
   *  scan-complete affordance reads as a point traveling along the
   *  outline rather than a wedge rotating across the body. Optional
   *  in the same way `maskDataUrl` is. */
  edgeMaskDataUrl?: string;
}

/** Source image the estimator receives. Accepts the raw File (uploaded
 *  or captured) or a pre-decoded ImageBitmap if the caller already has
 *  one. The provider is responsible for releasing GPU/decoded resources
 *  it allocates internally — the image is processed in memory only. */
export type EstimatorInput = File | ImageBitmap;

/** Streaming progress events emitted while estimation runs. Lets the UI
 *  apply the segmentation mask the moment it's available, rather than
 *  waiting for the whole pipeline (pose landmarking, measurement
 *  derivation) to complete. Optional — providers that can't emit
 *  intermediate state just skip these. */
export type EstimatorProgress =
  | { stage: 'segment-done'; maskDataUrl: string; edgeMaskDataUrl?: string }
  | { stage: 'pose-done' }
  | { stage: 'measurements-done' };

export type EstimatorProgressFn = (event: EstimatorProgress) => void;

export interface MeasurementProvider {
  /** Run the estimation pipeline. Throws if the image is unreadable or
   *  no body can be detected — caller surfaces those as user-facing
   *  guidance. Returns a partial measurement set keyed by the existing
   *  MeasurementZone names. `onProgress` lets the UI react to
   *  intermediate stages (e.g. show the chromakey mask the moment
   *  segmentation finishes). */
  estimateMeasurements(
    image: EstimatorInput,
    heightCm: number,
    onProgress?: EstimatorProgressFn,
  ): Promise<MeasurementEstimate>;
  /** Optional readiness check used by the capture page to pre-warm a
   *  heavy model before the user finishes the height step, so the
   *  inference step doesn't introduce a perceived stall. */
  warmup?(): Promise<void>;
  /** Human-readable identifier surfaced in dev tools / telemetry. */
  readonly name: string;
}

// In-browser MeasurementProvider built on MediaPipe Tasks Vision.
// Runs Pose Landmarker (33 keypoints) and Image Segmenter (selfie
// segmentation mask) on the user's device. The photo never leaves the
// device. Only the derived `MeasurementEstimate` (a Record<Zone, cm>)
// is ever persisted.
//
// Model + WASM assets are fetched from Google's mediapipe-models CDN
// on first run, then cached by the browser. Cold-start cost is
// roughly 10-15 MB; warm runs are instant.
//
// Bundle posture: this file imports `@mediapipe/tasks-vision`
// statically, so it adds ~200-500 KB to whatever chunk imports it.
// `provider/index.ts` only loads it lazily, and the scan flow is
// itself a lazy route, so nothing ships on the initial bundle.

import {
  FilesetResolver,
  PoseLandmarker,
  ImageSegmenter,
  type NormalizedLandmark,
  type PoseLandmarkerResult,
  type ImageSegmenterResult,
} from '@mediapipe/tasks-vision';

import type { MeasurementZone } from '@/types/domain';
import type {
  EstimateConfidence,
  EstimatorInput,
  EstimatorProgressFn,
  MeasurementEstimate,
  MeasurementProvider,
} from './types';

// CDN paths. Google publishes these alongside the npm package; pinning
// to "latest" gives us automatic patch fixes without re-deploying.
const VISION_WASM_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm';
const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';
const SEGMENTER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

// ──────────────────────────────────────────────────────────────────────
// Singletons + init
// ──────────────────────────────────────────────────────────────────────

let poseLandmarker: PoseLandmarker | null = null;
let imageSegmenter: ImageSegmenter | null = null;
let initPromise: Promise<void> | null = null;
// FilesetResolver result cached so we don't refetch the WASM bundle
// on each rebuild. Tasks-Vision allows constructing multiple tasks
// against the same fileset.
let cachedFileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;

async function createPoseLandmarker(): Promise<PoseLandmarker> {
  if (!cachedFileset) cachedFileset = await FilesetResolver.forVisionTasks(VISION_WASM_PATH);
  return PoseLandmarker.createFromOptions(cachedFileset, {
    baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: 'GPU' },
    runningMode: 'IMAGE',
    numPoses: 1,
  });
}

async function createImageSegmenter(): Promise<ImageSegmenter> {
  if (!cachedFileset) cachedFileset = await FilesetResolver.forVisionTasks(VISION_WASM_PATH);
  return ImageSegmenter.createFromOptions(cachedFileset, {
    baseOptions: { modelAssetPath: SEGMENTER_MODEL_URL, delegate: 'GPU' },
    runningMode: 'IMAGE',
    outputCategoryMask: true,
    outputConfidenceMasks: false,
  });
}

async function init(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    [poseLandmarker, imageSegmenter] = await Promise.all([
      createPoseLandmarker(),
      createImageSegmenter(),
    ]);
  })();
  return initPromise;
}

/**
 * Run a MediaPipe task; if it throws (typically a GPU delegate
 * texture-binding error when the second call hits a differently-
 * sized image), tear down the singleton and recreate it before
 * retrying once. After that we propagate the failure.
 */
async function runWithRecovery<T>(
  taskName: 'pose' | 'segmenter',
  fn: () => T,
): Promise<T> {
  try {
    return fn();
  } catch (err) {
    console.warn(`[mediapipe] ${taskName} failed, recreating task and retrying`, err);
    if (taskName === 'pose') {
      poseLandmarker?.close();
      poseLandmarker = await createPoseLandmarker();
    } else {
      imageSegmenter?.close();
      imageSegmenter = await createImageSegmenter();
    }
    return fn();
  }
}

async function decodeImage(input: EstimatorInput): Promise<ImageBitmap> {
  if (input instanceof ImageBitmap) return input;
  return await createImageBitmap(input);
}

// ──────────────────────────────────────────────────────────────────────
// Pose landmark index constants — MediaPipe ships 33 keypoints
// ──────────────────────────────────────────────────────────────────────

const LM = {
  NOSE: 0,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

// ──────────────────────────────────────────────────────────────────────
// Geometry helpers
// ──────────────────────────────────────────────────────────────────────

interface Px {
  x: number;
  y: number;
}

function toPx(lm: NormalizedLandmark, w: number, h: number): Px {
  return { x: lm.x * w, y: lm.y * h };
}

function dist(a: Px, b: Px): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function mid(a: Px, b: Px): Px {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/** Polyline distance through a series of points (shoulder → elbow →
 *  wrist for sleeve length, hip → knee → ankle for inseam, etc). */
function polylineDist(...pts: Px[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1]!, pts[i]!);
  return total;
}

// Ramanujan's first approximation for ellipse circumference. Used to
// estimate torso girths from a single front-view width by assuming the
// torso cross-section is an ellipse with depth ≈ ratio × width.
function ellipseCircumference(widthCm: number, depthRatio = 0.6): number {
  const a = widthCm / 2;
  const b = a * depthRatio;
  const h = ((a - b) ** 2) / ((a + b) ** 2 || 1);
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

/** Near-circular cross-section (limbs) — diameter × π. */
function circleCircumference(diameterCm: number): number {
  return Math.PI * diameterCm;
}

// ──────────────────────────────────────────────────────────────────────
// Mask helpers
// ──────────────────────────────────────────────────────────────────────

/**
 * Convert the segmenter's category mask to a transparent-on-opaque
 * PNG data URL the UI can use as `mask-image`. Category mask is a
 * Uint8Array where `0` = background and any non-zero value = person.
 * We render it to a hidden canvas as `rgba(0,0,0,1)` for person pixels
 * and `rgba(0,0,0,0)` for background, then export as PNG.
 */
/**
 * Dilate a binary mask by `radius` pixels using a simple box morphology.
 * Cheap O(N · r²) sweep that's plenty fast for selfie-segmenter output
 * (~600×800 px, ~10ms on a phone for r=2). Used to build the edge band
 * mask: dilated XOR original = a thin ring tracing the silhouette.
 */
function dilateMask(
  mask: Uint8Array,
  width: number,
  height: number,
  radius: number,
): Uint8Array {
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let hit = false;
      for (let dy = -radius; dy <= radius && !hit; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -radius; dx <= radius && !hit; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          if (mask[yy * width + xx]! > 0) hit = true;
        }
      }
      out[y * width + x] = hit ? 255 : 0;
    }
  }
  return out;
}

/**
 * Edge band: pixels that are inside the dilated mask but outside the
 * original mask. Forms a thin ring tracing the silhouette's outline.
 */
function buildEdgeMask(
  mask: Uint8Array,
  width: number,
  height: number,
  radius = 2,
): Uint8Array {
  const dilated = dilateMask(mask, width, height, radius);
  const edge = new Uint8Array(mask.length);
  for (let i = 0; i < mask.length; i++) {
    edge[i] = dilated[i]! > 0 && mask[i]! === 0 ? 255 : 0;
  }
  return edge;
}

function maskToDataUrl(
  mask: Uint8Array,
  width: number,
  height: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas not available for mask conversion');
  const img = ctx.createImageData(width, height);
  // Mask values from the selfie segmenter: 0 = background, 255 = person.
  for (let i = 0; i < mask.length; i++) {
    const isPerson = mask[i]! > 0 ? 255 : 0;
    const px = i * 4;
    img.data[px] = 255;
    img.data[px + 1] = 255;
    img.data[px + 2] = 255;
    img.data[px + 3] = isPerson;
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/** Find the topmost and bottommost rows containing any person-pixel
 *  in the mask. Used to derive image-wide cm-per-pixel scale from the
 *  user's stated height, which is more accurate than relying on the
 *  pose landmarks (those don't reach the top of the head). */
function maskVerticalExtent(
  mask: Uint8Array,
  width: number,
  height: number,
): { top: number; bottom: number } | null {
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    let rowHasPerson = false;
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x]! > 0) {
        rowHasPerson = true;
        break;
      }
    }
    if (rowHasPerson) {
      if (top < 0) top = y;
      bottom = y;
    }
  }
  return top < 0 ? null : { top, bottom };
}

/** Horizontal scan of the mask at a given y — returns the width in
 *  pixels of the person at that row, or 0 if the row has no person.
 *  Used to derive bust/waist/hip/limb widths. */
function maskWidthAtRow(
  mask: Uint8Array,
  width: number,
  y: number,
): number {
  if (y < 0 || y >= mask.length / width) return 0;
  let left = -1;
  let right = -1;
  for (let x = 0; x < width; x++) {
    if (mask[y * width + x]! > 0) {
      if (left < 0) left = x;
      right = x;
    }
  }
  return left < 0 ? 0 : right - left;
}

/** Average the mask width across a band ± `radius` rows around `y` so
 *  a single noisy row doesn't dominate. */
function avgMaskWidth(
  mask: Uint8Array,
  width: number,
  height: number,
  y: number,
  radius = 4,
): number {
  let total = 0;
  let count = 0;
  for (let dy = -radius; dy <= radius; dy++) {
    const yy = Math.max(0, Math.min(height - 1, y + dy));
    const w = maskWidthAtRow(mask, width, yy);
    if (w > 0) {
      total += w;
      count++;
    }
  }
  return count ? total / count : 0;
}

// ──────────────────────────────────────────────────────────────────────
// Measurement derivation
// ──────────────────────────────────────────────────────────────────────

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

interface DerivationInputs {
  pose: PoseLandmarkerResult;
  mask: Uint8Array | null;
  width: number;
  height: number;
  heightCm: number;
}

function deriveMeasurements(inputs: DerivationInputs): MeasurementEstimate {
  const { pose, mask, width, height, heightCm } = inputs;
  const landmarks = pose.landmarks[0];
  if (!landmarks) {
    return { measurements: {}, confidence: {} };
  }

  // Pull keypoints we care about, in pixel space.
  const p = (i: number) => toPx(landmarks[i]!, width, height);
  const lShoulder = p(LM.LEFT_SHOULDER);
  const rShoulder = p(LM.RIGHT_SHOULDER);
  const lElbow = p(LM.LEFT_ELBOW);
  const rElbow = p(LM.RIGHT_ELBOW);
  const lWrist = p(LM.LEFT_WRIST);
  const rWrist = p(LM.RIGHT_WRIST);
  const lHip = p(LM.LEFT_HIP);
  const rHip = p(LM.RIGHT_HIP);
  const lKnee = p(LM.LEFT_KNEE);
  const rKnee = p(LM.RIGHT_KNEE);
  const lAnkle = p(LM.LEFT_ANKLE);
  const rAnkle = p(LM.RIGHT_ANKLE);
  const lHeel = p(LM.LEFT_HEEL);
  const rHeel = p(LM.RIGHT_HEEL);
  const lFootIndex = p(LM.LEFT_FOOT_INDEX);
  const rFootIndex = p(LM.RIGHT_FOOT_INDEX);
  const lIndex = p(LM.LEFT_INDEX);
  const rIndex = p(LM.RIGHT_INDEX);
  const lEar = p(LM.LEFT_EAR);
  const rEar = p(LM.RIGHT_EAR);
  const nose = p(LM.NOSE);

  // Scale: prefer mask-based vertical extent (includes hair / top of
  // head), fall back to ear-to-foot polyline if mask is unavailable.
  let cmPerPixel: number;
  if (mask) {
    const extent = maskVerticalExtent(mask, width, height);
    if (extent && extent.bottom > extent.top) {
      cmPerPixel = heightCm / (extent.bottom - extent.top);
    } else {
      cmPerPixel = heightCm / Math.max(1, dist(mid(lEar, rEar), mid(lFootIndex, rFootIndex)));
    }
  } else {
    cmPerPixel = heightCm / Math.max(1, dist(mid(lEar, rEar), mid(lFootIndex, rFootIndex)));
  }
  const px2cm = (px: number) => px * cmPerPixel;

  // ── Lengths (keypoint-derived, high confidence) ─────────────────────
  const measurements: Partial<Record<MeasurementZone, number>> = {};
  const confidence: Partial<Record<MeasurementZone, EstimateConfidence>> = {};

  // Shoulder width
  measurements.shoulder = round1(px2cm(dist(lShoulder, rShoulder)));
  confidence.shoulder = 'high';

  // Sleeve length: shoulder → elbow → wrist, averaged L/R
  const sleeveL = polylineDist(lShoulder, lElbow, lWrist);
  const sleeveR = polylineDist(rShoulder, rElbow, rWrist);
  measurements.sleeve = round1(px2cm((sleeveL + sleeveR) / 2));
  confidence.sleeve = 'high';

  // Torso lengths
  const shoulderMid = mid(lShoulder, rShoulder);
  const hipMid = mid(lHip, rHip);
  const torsoLengthPx = dist(shoulderMid, hipMid);
  measurements['back-length'] = round1(px2cm(torsoLengthPx));
  measurements['front-length'] = round1(px2cm(torsoLengthPx * 1.02)); // ~2% taller on the front
  confidence['back-length'] = 'high';
  // front-length is approximated from back-length on a frontal photo,
  // so it's lower confidence than back-length.
  confidence['front-length'] = 'low';

  // Inseam: hip → knee → ankle, averaged L/R
  const inseamL = polylineDist(lHip, lKnee, lAnkle);
  const inseamR = polylineDist(rHip, rKnee, rAnkle);
  measurements.inseam = round1(px2cm((inseamL + inseamR) / 2));
  confidence.inseam = 'high';

  // Outseam: hip → ankle (straight), averaged L/R
  const outseamL = dist(lHip, lAnkle);
  const outseamR = dist(rHip, rAnkle);
  measurements.outseam = round1(px2cm((outseamL + outseamR) / 2));
  confidence.outseam = 'high';

  // Rise: rough estimate as shoulder→hip midpoint minus shoulder
  // height. Single-photo rise is inherently approximate.
  measurements.rise = round1(px2cm(torsoLengthPx * 0.35));
  confidence.rise = 'low';

  // Hand length: wrist → index finger
  const handL = dist(lWrist, lIndex);
  const handR = dist(rWrist, rIndex);
  measurements['hand-length'] = round1(px2cm((handL + handR) / 2));
  confidence['hand-length'] = 'low';

  // Foot length: heel → foot-index
  const footL = dist(lHeel, lFootIndex);
  const footR = dist(rHeel, rFootIndex);
  measurements['foot-length'] = round1(px2cm((footL + footR) / 2));
  confidence['foot-length'] = 'low';

  // ── Widths + circumferences (mask-derived) ──────────────────────────
  if (mask) {
    // Bust: horizontal scan ~25% down from shoulders toward hips.
    const bustY = Math.round(shoulderMid.y + (hipMid.y - shoulderMid.y) * 0.25);
    const bustWidthPx = avgMaskWidth(mask, width, height, bustY);
    if (bustWidthPx > 0) {
      const bustWidthCm = px2cm(bustWidthPx);
      measurements.bust = round1(ellipseCircumference(bustWidthCm, 0.55));
      measurements.underbust = round1(ellipseCircumference(bustWidthCm * 0.92, 0.55));
      confidence.bust = 'low';
      confidence.underbust = 'low';
    }

    // Waist: scan around 55% down between shoulders and hips, take the
    // narrowest band so we land on the actual waist not the upper torso.
    const waistTopY = Math.round(shoulderMid.y + (hipMid.y - shoulderMid.y) * 0.45);
    const waistBottomY = Math.round(shoulderMid.y + (hipMid.y - shoulderMid.y) * 0.7);
    let narrowest = Infinity;
    for (let y = waistTopY; y <= waistBottomY; y++) {
      const w = maskWidthAtRow(mask, width, y);
      if (w > 0 && w < narrowest) narrowest = w;
    }
    if (Number.isFinite(narrowest) && narrowest > 0) {
      const waistWidthCm = px2cm(narrowest);
      measurements.waist = round1(ellipseCircumference(waistWidthCm, 0.7));
      confidence.waist = 'low';
    }

    // Hip: scan at hip-keypoint y level
    const hipWidthPx = avgMaskWidth(mask, width, height, Math.round(hipMid.y));
    if (hipWidthPx > 0) {
      const hipWidthCm = px2cm(hipWidthPx);
      measurements.hip = round1(ellipseCircumference(hipWidthCm, 0.65));
      confidence.hip = 'low';
    }

    // Across-chest / across-back: take the shoulder-keypoint y row.
    const chestWidthPx = avgMaskWidth(mask, width, height, Math.round(shoulderMid.y + 8));
    if (chestWidthPx > 0) {
      const chestWidthCm = px2cm(chestWidthPx);
      measurements['across-chest'] = round1(chestWidthCm * 0.85);
      measurements['across-back'] = round1(chestWidthCm * 0.92);
      confidence['across-chest'] = 'low';
      confidence['across-back'] = 'low';
    }

    // Neck: scan between nose and shoulder midpoint.
    const neckY = Math.round((nose.y + shoulderMid.y) / 2);
    const neckWidthPx = avgMaskWidth(mask, width, height, neckY, 2);
    if (neckWidthPx > 0) {
      measurements.neck = round1(circleCircumference(px2cm(neckWidthPx)));
      confidence.neck = 'low';
    }

    // Limbs — width at midpoint of each segment, treated as ~circular
    const upperArmY = Math.round((lShoulder.y + lElbow.y) / 2);
    const upperArmWidth = avgMaskWidth(mask, width, height, upperArmY, 2);
    if (upperArmWidth > 0) {
      measurements['upper-arm'] = round1(circleCircumference(px2cm(upperArmWidth * 0.55)));
      confidence['upper-arm'] = 'low';
    }
    const forearmY = Math.round((lElbow.y + lWrist.y) / 2);
    const forearmWidth = avgMaskWidth(mask, width, height, forearmY, 2);
    if (forearmWidth > 0) {
      measurements.forearm = round1(circleCircumference(px2cm(forearmWidth * 0.5)));
      confidence.forearm = 'low';
    }
    const wristWidth = avgMaskWidth(mask, width, height, Math.round(lWrist.y), 2);
    if (wristWidth > 0) {
      measurements.wrist = round1(circleCircumference(px2cm(wristWidth * 0.55)));
      confidence.wrist = 'low';
    }
    const thighY = Math.round((lHip.y + lKnee.y) / 2);
    const thighWidth = avgMaskWidth(mask, width, height, thighY, 2);
    if (thighWidth > 0) {
      measurements.thigh = round1(circleCircumference(px2cm(thighWidth * 0.5)));
      confidence.thigh = 'low';
    }
    const kneeWidth = avgMaskWidth(mask, width, height, Math.round(lKnee.y), 2);
    if (kneeWidth > 0) {
      measurements.knee = round1(circleCircumference(px2cm(kneeWidth * 0.55)));
      confidence.knee = 'low';
    }
    const calfY = Math.round((lKnee.y + lAnkle.y) / 2);
    const calfWidth = avgMaskWidth(mask, width, height, calfY, 2);
    if (calfWidth > 0) {
      measurements.calf = round1(circleCircumference(px2cm(calfWidth * 0.5)));
      confidence.calf = 'low';
    }
    const ankleWidth = avgMaskWidth(mask, width, height, Math.round(lAnkle.y), 2);
    if (ankleWidth > 0) {
      measurements.ankle = round1(circleCircumference(px2cm(ankleWidth * 0.6)));
      confidence.ankle = 'low';
    }

    // Lower-leg length: knee → ankle
    measurements['lower-leg-length'] = round1(px2cm(dist(lKnee, lAnkle)));
    confidence['lower-leg-length'] = 'high';

    // Hand circumference: estimate from hand-length × 1.05 (rough)
    if (measurements['hand-length']) {
      measurements['hand-circumference'] = round1(measurements['hand-length']! * 1.05);
      confidence['hand-circumference'] = 'low';
    }

    // Head circumference: mask diameter at ear height
    const earY = Math.round((lEar.y + rEar.y) / 2);
    const headWidthPx = avgMaskWidth(mask, width, height, earY, 2);
    if (headWidthPx > 0) {
      measurements['head-circumference'] = round1(
        ellipseCircumference(px2cm(headWidthPx), 0.85),
      );
      confidence['head-circumference'] = 'low';
    }
  }

  return { measurements, confidence };
}

// ──────────────────────────────────────────────────────────────────────
// Provider factory
// ──────────────────────────────────────────────────────────────────────

export function createMediaPipeProvider(): MeasurementProvider {
  return {
    name: 'mediapipe-browser',

    async warmup() {
      await init();
    },

    async estimateMeasurements(
      input: EstimatorInput,
      heightCm: number,
      onProgress?: EstimatorProgressFn,
    ): Promise<MeasurementEstimate> {
      await init();
      const bitmap = await decodeImage(input);
      // Intentional UX pacing between stages. Each MediaPipe model
      // takes 50-300ms on a phone, which adds up to a sub-second
      // scan with no chance for the user to register what's
      // happening. The holds give the chromakey + status pill +
      // progress bar time to read as deliberate AI work. If we ever
      // start optimising for raw speed (e.g. real-time mirror mode)
      // these go away; right now the perceived effort is the value.
      const SCAN_PACE_MS = {
        afterSegment: 900,
        afterPose: 500,
      };

      try {
        // Step 1: segmentation first — fast, and lets the UI flip on
        // the chromakey overlay before pose finishes. Wrapped in
        // runWithRecovery because the MediaPipe GPU delegate can
        // throw on the second call if the new bitmap's dimensions
        // differ from the previous one (stale internal texture
        // binding). The wrapper retries once after recreating the
        // task; transparent to the caller.
        const segResult: ImageSegmenterResult = await runWithRecovery(
          'segmenter',
          () => imageSegmenter!.segment(bitmap),
        );
        const categoryMask = segResult.categoryMask;
        let mask: Uint8Array | null = null;
        let maskDataUrl: string | undefined;
        let edgeMaskDataUrl: string | undefined;
        if (categoryMask) {
          // categoryMask.getAsUint8Array() returns 0 for the person
          // category in selfie segmenter, 255 for background. Invert it
          // so person = non-zero, background = 0 (matches the rest of
          // the file's mental model).
          const raw = categoryMask.getAsUint8Array();
          mask = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) mask[i] = raw[i] === 0 ? 255 : 0;
          maskDataUrl = maskToDataUrl(mask, bitmap.width, bitmap.height);
          // Edge-only mask: a 2px ring along the silhouette outline.
          // The UI clips the rotating sweep to this so the bright
          // highlight travels ALONG the perimeter instead of pulsing
          // across the whole body.
          const edge = buildEdgeMask(mask, bitmap.width, bitmap.height, 2);
          edgeMaskDataUrl = maskToDataUrl(edge, bitmap.width, bitmap.height);
          // Release the underlying MPMask buffer back to MediaPipe.
          categoryMask.close();
          onProgress?.({ stage: 'segment-done', maskDataUrl, edgeMaskDataUrl });
          // Hold so the chromakey effect is visible long enough to
          // read as "the AI just locked on to the body."
          await new Promise((r) => setTimeout(r, SCAN_PACE_MS.afterSegment));
        }

        // Step 2: pose landmarks. Same recovery wrapper as the
        // segmenter — landmarker is just as susceptible to the
        // GPU-texture-binding crash on re-use against a new image
        // size.
        const pose: PoseLandmarkerResult = await runWithRecovery(
          'pose',
          () => poseLandmarker!.detect(bitmap),
        );
        onProgress?.({ stage: 'pose-done' });
        // Hold so the "Measuring" stage gets its own beat before
        // measurements-done fires.
        await new Promise((r) => setTimeout(r, SCAN_PACE_MS.afterPose));

        if (!pose.landmarks.length) {
          throw new Error(
            "Couldn't detect a body in the photo. Try again with a plainer background and the full body in frame.",
          );
        }

        // Step 3: derive measurements.
        const estimate = deriveMeasurements({
          pose,
          mask,
          width: bitmap.width,
          height: bitmap.height,
          heightCm,
        });
        onProgress?.({ stage: 'measurements-done' });

        return { ...estimate, maskDataUrl, edgeMaskDataUrl };
      } finally {
        bitmap.close();
      }
    },
  };
}

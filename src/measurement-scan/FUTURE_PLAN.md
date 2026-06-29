# Measurement Scan — Future Plan

> Living doc. Covers what's shipped, what's next, and the path to a
> precision-tier server-backed estimator. Read alongside
> `provider/types.ts` (the swap point) and the system prompt at
> `concept/body-measurement-feature-system-prompt.md`.

---

## 1. Phase status

| Phase | Status | Provider | Notes |
| --- | --- | --- | --- |
| Phase 0 — manual entry | Shipped | n/a | 26-zone flat list at `/client/profile/measurements/:id` |
| Phase 1.0 — scaffold | Shipped 2026-06-27 | `mock` | Slide-up flow, height input, photo capture, deterministic anthropometric mock that ignores the photo |
| Phase 1.1 — in-browser MediaPipe | In progress 2026-06-28 | `mediapipe` | Real pose + segmentation + chromakey overlay |
| Phase 1.2 — accuracy passes | Planned | `mediapipe` | Calibration markers, multi-keypoint smoothing, ellipse refinement |
| Phase 2 — precision tier | Planned | `mediapipe-then-server` | SMPL-X mesh fitting on a Python service. Keypoints + mask uploaded; photo stays on device |
| Phase 2.5 — multi-view | Hypothetical | `mediapipe-multi-photo` | Optional side photo for tighter circumferences |

Everything past Phase 1.1 is gated on Phase 1.1 user signal. If the
browser-only flow lands well enough for the marketplace, Phase 2 is
optional polish, not a requirement.

---

## 2. Architectural decisions already locked

These are non-negotiable across every future phase. They are baked into
`provider/types.ts` and the integration seams in `MeasurementEditPage`
+ `useMeasurementsStore`. Any new provider must respect them.

1. **The `MeasurementProvider` interface is the only swap point.** No UI
   code knows or cares which provider is active. New providers ship as
   one file in `provider/` + a single-line change in `provider/index.ts`.
2. **The photo never leaves the device.** Even when Phase 2 lands, only
   derived geometric data (keypoints + segmentation mask) crosses the
   network. This is a marketing claim we will make publicly.
3. **All values use the existing `MeasurementZone` keys.** No
   schema additions per provider. If a provider can't derive a zone,
   it's absent from the result.
4. **Estimates are editable and clearly labelled.** Every auto-filled
   value lands in the existing edit list with an "Estimated" or
   "Verify" badge. Save through the existing `/measurements/:id` route.
5. **Manual entry remains the primary path.** The scan flow is an
   optional shortcut. Deleting `src/measurement-scan/` must leave
   manual entry untouched.

---

## 3. Phase 1.1 — in-browser MediaPipe (now)

Wire pose + segmentation in the user's browser. Photo never leaves the
device. The mock provider is replaced.

**Models:**

- **Pose Landmarker** (`pose_landmarker_lite.task`) — 33 normalised
  body keypoints. ~5-10 MB lazy fetch from Google's CDN, cached after
  first run.
- **Image Segmenter** (`selfie_segmenter.tflite`) — binary
  person-vs-background mask. ~1-2 MB.
- **WASM runtime** — ~3 MB from `@mediapipe/tasks-vision`'s CDN.

**Total cold-start cost:** ~10-15 MB once per device, then cached. The
package itself adds ~200-500 KB to the lazy-loaded ScanFlow chunk.

**Derivation logic:**

| Field | Source | Confidence |
| --- | --- | --- |
| `shoulder` | Pixel distance `LEFT_SHOULDER` ↔ `RIGHT_SHOULDER` × scale | high |
| `sleeve` | Shoulder → elbow → wrist polyline, averaged L/R | high |
| `back-length` | Shoulder midpoint → hip midpoint | high |
| `front-length` | Same, with frontal offset | high |
| `inseam` | Hip → knee → ankle polyline, averaged | high |
| `outseam` | Hip → ankle (straight) | high |
| `rise` | Hip midpoint → derived crotch | medium |
| `hand-length` | Wrist → index finger | medium |
| `foot-length` | Heel → foot-index | medium |
| `bust`, `underbust`, `waist`, `hip`, `across-chest`, `across-back` | Horizontal mask scan at the corresponding keypoint y, then elliptical circumference (depth ≈ 0.6 × width) | low |
| `upper-arm`, `forearm`, `thigh`, `knee`, `calf`, `ankle`, `wrist` | Mask scan at the limb's keypoint y, near-circular circumference | low |
| `neck` | Mask scan between shoulder-midpoint and nose | low |
| `head-circumference` | Mask diameter at ear height × π | low |

**Scale source:** mask-based, not keypoint-based. `cmPerPixel = heightCm
÷ (bottommostMaskRow − topmostMaskRow)`. More accurate than keypoints
since pose landmarks don't extend to the top of the head.

**Chromakey overlay (the silhouette-clipped scanning animation):**

1. Segmenter runs first (faster of the two models).
2. Mask is converted to a transparent-on-opaque PNG dataURL.
3. The PNG is applied to the scan overlay layers via
   `-webkit-mask-image` / `mask-image`.
4. The scan line, glow, and grid now visibly hug the person's
   silhouette instead of the rectangular photo.

**Progress callback:** the provider accepts an optional `onProgress`
hook so the UI can apply the mask the moment segmentation finishes,
without waiting for pose landmarking to complete. Net visible effect:
~300 ms of rectangular scan, then the chromakey snaps in for the rest
of the run.

---

## 4. Phase 1.2 — accuracy passes (later)

Once Phase 1.1 ships and we have field data, the easy wins are:

1. **Calibration card overlay.** Hold a standard credit card or A4
   sheet at chest-level. Detection gives us a real-world pixel-to-cm
   ratio with a much lower error margin than the head-to-foot
   approximation.
2. **Pose smoothing across multiple frames.** Instead of one photo, the
   user takes a 1-second burst. Average the keypoints across N frames
   to reduce noise.
3. **Better depth assumption for ellipse model.** Current code uses
   `depth = 0.6 × width` for the torso. Real ratios vary by body type;
   a few user-tunable presets ("athletic", "broad-shoulders",
   "narrow-shoulders") could improve waist/bust accuracy.
4. **Front-vs-three-quarter pose detection.** Reject photos where the
   user isn't square to the camera, with clear feedback ("turn to
   face the camera").
5. **Plausibility checks.** Cross-check derived measurements against
   anthropometric ratios to catch obvious errors before showing
   estimates ("hip < waist" usually means the segmentation failed).

None of these need a server. All are JS work.

---

## 5. Phase 2 — precision tier with Python (planned, not built)

When we hit the accuracy ceiling of Phase 1, this is the escape hatch.

### 5.1 Architecture

```
[Browser]                                  [Python service]
  MediaPipe (pose + segment)
  ├─ landmarks (10 KB JSON)
  ├─ mask (~100 KB PNG)
  └─ height + user_id
       POST /api/measurements/precision  ────►   SMPL-X mesh fitting
                                                  derive measurements from mesh
                                                  return values + optional 3D
                                                  mesh data
   ◄────────────────────────────────────────────  result
```

### 5.2 What gets sent (privacy posture)

**Sent:**

- 33 keypoints as `{ x, y, z, visibility }` array
- Segmentation mask as a single-channel PNG (white = person)
- User's height in cm
- User's measurement profile ID
- Auth bearer (existing token)

**Never sent:**

- The raw photo
- Any image bytes that could be reconstructed into a face/body identification

The mask is an abstraction. A black silhouette PNG of a body says
nothing identifying about the person and is not recoverable into a
photo.

### 5.3 Server stack (proposed)

- **FastAPI** (Python 3.11+)
- **PyTorch** + **SMPL-X** (open body-mesh model)
- **Modal** or **Replicate** as the serverless GPU backend so we only
  pay for inference time (cold-start trade-off acceptable for a one-off
  scan)
- **Redis** for short-lived job tracking (the scan returns ~5-15
  seconds; we may want a job queue rather than a sync request)
- **No persistent storage of inputs.** RAM only, discarded after the
  request returns.

### 5.4 Accuracy target

Phase 1.1 (in-browser): ±3-5 cm on circumferences.
Phase 2 (server SMPL-X): ±1-2 cm on circumferences.

For most marketplace use cases (a tailor needs to know your size, not
clinical anatomy), Phase 1.1 is enough. Phase 2 is a paid "Pro"
add-on or a backup for high-end bespoke orders.

### 5.5 Provider implementation sketch

```ts
// src/measurement-scan/provider/mediapipe-then-server.ts
export function createServerPrecisionProvider(): MeasurementProvider {
  const browser = createMediaPipeProvider();
  return {
    name: 'mediapipe-then-server',
    warmup: browser.warmup,
    async estimateMeasurements(image, heightCm, onProgress) {
      // Step 1: run MediaPipe locally to get keypoints + mask
      const local = await browser.estimateMeasurements(image, heightCm, onProgress);

      // Step 2: send the abstracted data to the precision endpoint
      const refined = await fetch('/api/measurements/precision', {
        method: 'POST',
        body: buildFormData({
          keypoints: local._raw.keypoints,
          mask: local._raw.maskPng,
          heightCm,
        }),
      }).then(r => r.json());

      // Step 3: merge — server values override; local values backfill
      return {
        measurements: { ...local.measurements, ...refined.measurements },
        confidence: { ...local.confidence, ...refined.confidence },
        maskDataUrl: local.maskDataUrl,
      };
    },
  };
}
```

UI / store / route stay untouched. Only `provider/index.ts` flips a
line to use the precision provider when the user opts in.

### 5.6 Cost considerations

- **Modal serverless GPU (H100 or A100):** ~$0.001-$0.003 per scan
  inference (rough estimate, varies by warm-vs-cold start)
- **Bandwidth:** negligible (the upload is ~100 KB, the response is
  ~5 KB of JSON)
- **At 1,000 scans/day:** ~$1-$3/day. Trivial.
- **Pricing model option:** "Free for browser-tier scans, premium
  $X/month for unlimited precision-tier scans." Or bundle into the
  existing `plusSubscriber` tier.

---

## 6. Phase 2.5 — multi-view fusion (hypothetical)

If after Phase 2 ships the accuracy is still not enough for serious
bespoke tailoring, this is the next step.

- User takes a front photo + a side photo
- Both run through MediaPipe locally
- Both sets of keypoints + masks are sent to the precision endpoint
- SMPL-X fits with constraints from both views
- Depth approximation in the circumference model becomes a real
  measurement instead of a fixed ratio

This roughly doubles capture friction (two photos instead of one) so
it should be optional and clearly labelled as the "best-effort"
tier.

---

## 7. Backend coordination

When Phase 2 lands, the backend team needs:

| Endpoint | Purpose | Notes |
| --- | --- | --- |
| `POST /api/measurements/precision` | Run SMPL-X fitting | Body: keypoints + mask + height + profile id. Returns measurements + confidence. No image bytes. |

The existing `PATCH /measurements/:id/zones` route continues to be the
single persistence path. The precision endpoint is purely a compute
service that returns numbers; the client still calls the existing
store action (`applyEstimatedZones`) to persist them.

Add to `BACKEND_TODO.md` when Phase 2 is greenlit. Don't add it now —
Phase 1.1 has to validate first.

---

## 8. Open questions parked for later

1. **Should we cache the mask + keypoints client-side?** If the user
   re-runs the scan with the same photo, we could skip re-running
   MediaPipe. Probably not worth the complexity in Phase 1.1.
2. **Voice-guided capture.** "Stand a bit further back, raise your
   arms slightly" via the Web Speech API. Nice polish, post-MVP.
3. **Calibration coupons.** Print a QR code with a known physical
   size; user holds it in the photo for an exact scale reference.
   Possible if accuracy demand grows.
4. **In-app camera vs file picker.** The Web Camera API would let
   us guide the user in real time (red overlay if pose is wrong, green
   if good). Adds permission friction; deferred.
5. **Body-type presets** (athletic / broad / narrow) to tune the
   circumference ellipse depth ratio. User-selectable; could ship in
   Phase 1.2.

---

## 9. Decision criteria for Phase 2

Build Phase 2 only if all of:

- Phase 1.1 is in production and used regularly
- We have feedback that browser-tier accuracy isn't enough for at least
  one customer cohort (high-end bespoke tailors, suit shops)
- The 1-3 cm gap matters enough that someone would pay for it
- We have an existing Python service or willingness to spin one up

If Phase 1.1 lands and no one complains about accuracy, we ship the
roadmap as-is and never touch Phase 2. That's a fine outcome.

---

## 10. Closing

The provider abstraction in `provider/types.ts` is the load-bearing
piece of this whole future. Everything else can be swapped, rewritten,
or moved. As long as new providers respect that interface and the
privacy posture, the UI doesn't notice when the engine room changes.

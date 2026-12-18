<script setup lang="ts">
// Photo-based measurement scan. Slide-up modal with three steps:
//
//   1. Guidance + height, required scale reference; the brief allows
//      this to be one-shot (not stored) so we keep it in component
//      state and discard it when the flow unmounts.
//   2. Capture, upload or shoot a full-body photo. Lives in memory
//      only (object URL revoked on unmount, ImageBitmap closed after
//      inference). Never uploaded to any server.
//   3. Review, show the estimated zones, let the user confirm and
//      save back to the existing measurement profile.
//
// The actual estimation is hidden behind `getProvider()` from
// `../provider`. Phase 1 uses the deterministic mock; the MediaPipe
// implementation drops in via the same interface with no changes to
// this page.

defineOptions({ name: 'MeasurementScanFlow' });
// Which scan-in-progress effect plays over the photo while the estimator
// runs. `'soft'` is the calm warm-wash + drifting shimmer (default).
// `'hud'` is the cyan grid + sweep-line + corner reticles ("hacker"
// look). Flip the constant to switch between them; both branches live
// in the template and styles below so we can A/B them without losing
// either implementation.
const SCAN_EFFECT: 'soft' | 'hud' = 'hud';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import FullScreenStep from '@/components/layout/FullScreenStep.vue';
import IconX from '@/components/icons/IconX.vue';
import { useMeasurementsStore } from '@/stores/measurements';
import { useUiStore } from '@/stores/ui';
import { toastUserError, userErrorMessage } from '@/utils/user-error';
import { ZONES, ZONES_BY_GROUP, ZONE_BY_KEY, formatLength } from '@/data/measurement-zones';
import { validateValues } from '@/utils/measurement-validation';
import type { MeasurementZone } from '@/types/domain';
import { getProvider, type MeasurementEstimate, type EstimatorProgress } from '../provider';
import { useBackDismiss } from '@/composables/useBackDismiss';

const store = useMeasurementsStore();
const ui = useUiStore();
const { scanOpen, scanProfileId } = storeToRefs(ui);

// Profile id comes from ui state, not route params. The modal mounts
// at the app root and is shown/hidden via `ui.scanOpen`, no route
// swap, so the launching page (measurement edit) never unmounts.
const profileId = computed(() => scanProfileId.value ?? '');
const profile = computed(() => (profileId.value ? store.byId(profileId.value) : null));
const unit = computed(() => profile.value?.unitPreference ?? 'cm');

// Toggle the profile's preferred display unit. Storage is always cm;
// this only changes what the user types + reads.
async function toggleUnit() {
  if (!profile.value) return;
  await store.setUnit(profile.value.id, unit.value === 'cm' ? 'in' : 'cm');
}

// Nudge the height input by a unit-appropriate step. cm uses 1cm bumps,
// inches use 0.5" bumps. Clamped to a positive value.
function nudgeHeight(delta: number) {
  const cur = parseFloat(heightInput.value);
  const base = Number.isFinite(cur) && cur > 0 ? cur : unit.value === 'cm' ? 170 : 67;
  const next = Math.max(0, base + delta);
  heightInput.value = unit.value === 'cm' ? String(Math.round(next)) : next.toFixed(1);
}
const HEIGHT_STEP = computed(() => (unit.value === 'cm' ? 1 : 0.5));

// Confirmation-aware close. If the scan finished but the user hasn't
// hit "Use these values", warn before dumping the results, the photo
// + estimate sit in component state and are gone the moment we
// unmount. The header X uses this so the user can't accidentally
// torch a scan they're mid-review on.
//
// The actual slide-up / slide-down animation is owned by the outer
// `<Transition name="scan-modal">` wrapper in the template; we just
// flip `ui.scanOpen` and Vue handles the rest. No manual
// closing-state + setTimeout dance, that was getting wedged the
// second time a user opened+closed the modal.
const showLeaveConfirm = ref(false);
function close() {
  if (estimate.value && !saving.value) {
    showLeaveConfirm.value = true;
    return;
  }
  ui.closeScan();
}
function confirmLeave() {
  showLeaveConfirm.value = false;
  // Wipe the in-progress scan before closing so reopening lands
  // clean (otherwise the photo + estimate stay in component state).
  resetScanFlow();
  ui.closeScan();
}

useBackDismiss(scanOpen, close);
useBackDismiss(showLeaveConfirm, () => (showLeaveConfirm.value = false));

// ─── Step state ─────────────────────────────────────────────────────
// Two visible steps: height, then scan + review on one surface. Step 2
// owns the entire scan narrative, upload, scan, review, save, so the
// user never loses sight of their photo while the AI processes it.
const step = ref<1 | 2>(1);
const TOTAL_STEPS = 2;

// ─── Step 1: height ─────────────────────────────────────────────────
// Entered in the profile's preferred unit; converted to cm immediately
// for the estimator since every internal value is cm.
const heightInput = ref('');
const heightCm = computed(() => {
  const n = parseFloat(heightInput.value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return unit.value === 'in' ? n * 2.54 : n;
});
const heightValid = computed(
  () => heightCm.value != null && heightCm.value >= 100 && heightCm.value <= 230,
);

// ─── Step 2: image ──────────────────────────────────────────────────
// `imageFile` is the raw File the user picked; `imageUrl` is an
// object URL for the preview. The URL is revoked on unmount so the
// browser can free the blob backing it. The image itself never
// leaves the device.
const imageFile = ref<File | null>(null);
const imageUrl = ref<string | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);
const heightInputEl = ref<HTMLInputElement | null>(null);

function pickFile() {
  fileInput.value?.click();
}

function onFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  if (!file) return;
  // Revoke any existing URL before swapping so we don't leak blobs
  // on rapid re-pick.
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value);
  imageFile.value = file;
  imageUrl.value = URL.createObjectURL(file);
  // Picking a new image after a completed scan must wipe the old
  // estimate + mask state. Without this, the results panel kept
  // showing the previous estimate and the bottom CTA still read
  // "Use these N values", tapping it ran applyAndExit() (saving
  // the STALE estimate) and closed the modal, which read to users
  // as "scanning a new photo closes the interface".
  estimate.value = null;
  maskDataUrl.value = null;
  edgeMaskDataUrl.value = null;
  scanStatus.value = 'idle';
  progressPct.value = 0;
  estimateError.value = null;
  // Reset the input so picking the same file twice still fires.
  input.value = '';
}

function clearImage() {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value);
  imageFile.value = null;
  imageUrl.value = null;
}

// ─── Step 2: scan + review (in-place) ───────────────────────────────
// Step 2 owns the whole scan narrative end-to-end. The image stays
// visible from upload through review; the progress bar fills as the
// provider streams events; when the run finishes the bar greens, the
// image shrinks, and the result list drops in below, all on the same
// surface, so the user feels "the AI actually processed *my* photo."
const estimating = ref(false);
const estimate = ref<MeasurementEstimate | null>(null);
const estimateError = ref<string | null>(null);
// Mask data URL emitted by the provider mid-run (segment-done stage).
// When this is set, the scan overlay layers clip themselves to the
// person silhouette via `mask-image`, so the scan line, glow, and grid
// visibly hug the body instead of filling the whole rectangle.
const maskDataUrl = ref<string | null>(null);
// Edge-only mask: a thin ring along the silhouette's outline. Used to
// clip the persistent rotating sweep so the bright spot travels ALONG
// the perimeter, not across the whole body interior.
const edgeMaskDataUrl = ref<string | null>(null);
// Status pill copy. Tracks the provider's progress so the user knows
// the model is working, not stuck.
const scanStatus = ref<'idle' | 'detecting' | 'scanning' | 'measuring' | 'complete'>('idle');
// Linear progress 0-100. Bumped at each provider milestone; the CSS
// transition on width handles the in-between smoothing.
const progressPct = ref(0);

const statusLabel = computed(() => {
  switch (scanStatus.value) {
    case 'detecting':
      return 'Detecting body';
    case 'scanning':
      return 'Scanning silhouette';
    case 'measuring':
      return 'Measuring';
    case 'complete':
      return 'Scan complete';
    default:
      return 'Ready to scan';
  }
});

const zoneList = computed(() => {
  if (!estimate.value)
    return [] as { zone: MeasurementZone; label: string; cm: number; confidence: 'high' | 'low' }[];
  return ZONES.filter((z) => estimate.value!.measurements[z.zone] != null).map((z) => ({
    zone: z.zone,
    label: z.label,
    cm: estimate.value!.measurements[z.zone] as number,
    confidence: estimate.value!.confidence[z.zone] ?? 'low',
  }));
});

// Body-region tabs over the result list, same shape the manual
// measurement page uses, so the user moves between the two surfaces
// without re-learning anything. Each region exposes only the zones
// the scan actually filled, plus a count chip per tab.
const resultGroups = computed(() =>
  ZONES_BY_GROUP.map((section) => {
    const rows = zoneList.value.filter((row) => section.zones.some((z) => z.zone === row.zone));
    return { group: section.group, label: section.label, rows };
  }).filter((g) => g.rows.length > 0),
);
const activeResultGroup = ref<string>('');
// Default to the first group that has any rows once results land.
watch(estimate, (next) => {
  if (next && resultGroups.value.length) {
    activeResultGroup.value = resultGroups.value[0]!.group;
  } else {
    activeResultGroup.value = '';
  }
});
const activeResultRows = computed(
  () => resultGroups.value.find((g) => g.group === activeResultGroup.value)?.rows ?? [],
);

// Confidence summary across the whole result set. Drives the retake
// advice callout: when more than half the detected zones came back
// low-confidence, the photo or pose is probably the limiter and the
// user gets a clear nudge to retry with a cleaner shot.
const lowConfidenceCount = computed(
  () => zoneList.value.filter((r) => r.confidence === 'low').length,
);
const lowConfidenceRatio = computed(() =>
  zoneList.value.length === 0 ? 0 : lowConfidenceCount.value / zoneList.value.length,
);
const shouldAdviseRetake = computed(
  () => zoneList.value.length > 0 && lowConfidenceRatio.value >= 0.5,
);

function onProviderProgress(event: EstimatorProgress) {
  if (event.stage === 'segment-done') {
    maskDataUrl.value = event.maskDataUrl;
    edgeMaskDataUrl.value = event.edgeMaskDataUrl ?? null;
    scanStatus.value = 'scanning';
    progressPct.value = 55;
  } else if (event.stage === 'pose-done') {
    scanStatus.value = 'measuring';
    progressPct.value = 82;
  } else if (event.stage === 'measurements-done') {
    progressPct.value = 100;
  }
}

async function runEstimate() {
  if (!imageFile.value || heightCm.value == null) return;
  estimating.value = true;
  estimateError.value = null;
  estimate.value = null;
  maskDataUrl.value = null;
  edgeMaskDataUrl.value = null;
  scanStatus.value = 'detecting';
  progressPct.value = 12;
  try {
    const provider = getProvider();
    const result = await provider.estimateMeasurements(
      imageFile.value,
      heightCm.value,
      onProviderProgress,
    );
    if (!Object.keys(result.measurements).length) {
      estimateError.value =
        "We couldn't pick out a full body in that photo. Try again with a plainer background.";
      ui.toast(estimateError.value, 'error');
      progressPct.value = 0;
      scanStatus.value = 'idle';
      estimating.value = false;
      return;
    }
    // Beat 1: green bar + chromakey + corner HUD held visible. The
    // user has to clearly see the bar fill, turn green, and the
    // silhouette highlight, that's the "we actually processed YOUR
    // photo" signal we're selling.
    scanStatus.value = 'complete';
    progressPct.value = 100;
    await new Promise((r) => setTimeout(r, 700));
    // Beat 2: cut the heavy scanning animations FIRST (HUD fades out
    // via Vue Transition). We wait for that fade to complete BEFORE
    // kicking the canvas shrink + results drop-in so the masked +
    // animated layers aren't all running at once, that simultaneous
    // clash is what was lagging the modal on weaker phones.
    estimating.value = false;
    await new Promise((r) => setTimeout(r, 340));
    // Beat 3: HUD is gone, animations stopped. Now shrink the canvas
    // and let the results drop in. These two are the only motion
    // happening now, so the device has the headroom.
    estimate.value = result;
  } catch (err) {
    // Log the actual stack, without this we were swallowing the
    // underlying failure (e.g. MediaPipe throwing on re-use of the
    // segmenter against a differently-sized bitmap) and only
    // showing a generic toast.
    console.error('[scan-flow] runEstimate failed', err);
    estimateError.value = userErrorMessage(
      err,
      'Estimation failed. Check the photo or skip back to manual entry.',
    );
    ui.toast(estimateError.value, 'error');
    progressPct.value = 0;
    scanStatus.value = 'idle';
    estimating.value = false;
    return;
  }
}

function rescan() {
  // Reset to "image picked, ready to scan" so the user can re-run on
  // the same photo (e.g. after re-positioning), without going back to
  // upload.
  estimate.value = null;
  maskDataUrl.value = null;
  edgeMaskDataUrl.value = null;
  scanStatus.value = 'idle';
  progressPct.value = 0;
  estimateError.value = null;
}

// Pre-warm MediaPipe the moment the user lands on step 2 (the photo
// step). By the time they actually pick an image, the WASM + models
// have usually finished downloading, so the inference itself feels
// instant rather than introducing a noticeable stall.
watch(step, async (next) => {
  if (next === 2) {
    try {
      await getProvider().warmup?.();
    } catch {
      /* warmup failures are non-fatal; surface at estimate time */
    }
  }
});

const saving = ref(false);
async function applyAndExit() {
  if (!estimate.value || !profile.value) return;
  saving.value = true;
  try {
    // The estimator doesn't clamp its outputs. Run the batch through the
    // shared validation gate (utils/measurement-validation, same cm
    // ranges the backend enforces): valid values get submitted, invalid
    // ones are dropped and named in the toast so the user enters them
    // manually (the edit list they land on next is the place to do it).
    // The store re-validates the merged object as a second gate.
    const { valid: inRange, issues } = validateValues(estimate.value.measurements);
    const skipped = issues.map((i) => i.zone);

    const { failedZones } = await store.applyEstimatedZones(
      profile.value.id,
      inRange,
      estimate.value.confidence,
    );

    const dropped = [...skipped, ...failedZones];
    const savedCount = Object.keys(inRange).length - failedZones.length;
    if (savedCount === 0) {
      ui.toast(
        'None of the estimates were usable, the photo may be off. Retake it or enter values manually.',
        'error',
      );
      return; // stay in the flow so the user can retake or bail out
    }
    const droppedNote = dropped.length
      ? ` ${dropped.length} value${dropped.length === 1 ? ' was' : 's were'} outside the expected range (${dropped
          .map((z) => ZONE_BY_KEY[z]?.label ?? z)
          .join(', ')}), add ${dropped.length === 1 ? 'it' : 'them'} manually.`
      : '';
    ui.toast(
      `Pre-filled ${savedCount} measurement${savedCount === 1 ? '' : 's'}, verify each before saving the profile.${droppedNote}`,
      dropped.length ? 'info' : 'success',
    );
    // Reset everything and close, same teardown the discard path
    // uses, so the next time the modal opens it lands clean.
    resetScanFlow();
    ui.closeScan();
  } catch (err) {
    // The real backend detail (422 / 401 / schema mismatch) goes to the
    // console; the user reads copy written for them.
    console.error('[measurement-scan] applyEstimatedZones failed', err);
    toastUserError(
      ui,
      err,
      "Couldn't save those values. Try once more or fall back to manual entry.",
      'measurement-scan:apply',
    );
  } finally {
    saving.value = false;
  }
}

// Wipe every piece of scan-session state. Called by the success
// path (apply + exit), the discard path (leave-confirm), and on
// deactivation so a KeepAlive cache hit can never resurrect a stale
// photo / estimate.
function resetScanFlow() {
  clearImage();
  estimate.value = null;
  estimateError.value = null;
  maskDataUrl.value = null;
  edgeMaskDataUrl.value = null;
  scanStatus.value = 'idle';
  progressPct.value = 0;
  estimating.value = false;
  saving.value = false;
  heightInput.value = '';
  step.value = 1;
}

// ─── Step nav + actions ─────────────────────────────────────────────
function next() {
  if (step.value === 1 && heightValid.value) step.value = 2;
  else if (step.value === 2 && imageFile.value && !estimate.value) void runEstimate();
}

function back() {
  if (step.value === 1) close();
  else if (step.value === 2) step.value = 1;
}

// CTA copy on step 2 morphs with the scan narrative: no image →
// hidden (the upload tile is the entry); image, no scan yet →
// "Estimate from photo"; mid-scan → progress label (disabled);
// complete → "Use these N values".
const ctaLabel = computed(() => {
  if (step.value === 1) return 'Continue';
  if (estimate.value) return saving.value ? 'Saving…' : `Use these ${zoneList.value.length} values`;
  if (estimating.value) return statusLabel.value;
  return 'Estimate from photo';
});

const ctaDisabled = computed(() => {
  if (step.value === 1) return !heightValid.value;
  if (saving.value) return true;
  if (estimating.value) return true;
  if (estimate.value) return false;
  return !imageFile.value;
});

function onCta() {
  if (step.value === 1) {
    next();
    return;
  }
  if (estimate.value) {
    void applyAndExit();
    return;
  }
  if (!estimating.value && imageFile.value) {
    void runEstimate();
  }
}

// Whenever ui.scanOpen flips false (whether via the X close, the
// success path, or programmatically from elsewhere), wipe all
// session state so the next open lands clean. Covers the case the
// previous onDeactivated hook used to handle when this was a route.
watch(scanOpen, (next) => {
  if (!next) resetScanFlow();
});

// Lock the underlying page from scrolling while the modal is open.
// Without this, momentum scrolls inside the modal sometimes bleed
// through to the host page once the modal's own scroll container
// hits an edge, reads as "the page behind the modal is moving",
// which is glitchy. Same pattern as NotificationsDrawer +
// SearchDrawer use. Restored to '' on close so any other lock
// owner (e.g. a drawer opened after) isn't trampled.
watch(scanOpen, (next) => {
  if (typeof document === 'undefined') return;
  document.documentElement.style.overflow = next ? 'hidden' : '';
});

// Cleanup: photo + object URL never persist beyond the flow, and
// restore the body scroll lock in case the component unmounts
// while still flagged open (HMR / nav race).
onBeforeUnmount(() => {
  resetScanFlow();
  if (typeof document !== 'undefined') document.documentElement.style.overflow = '';
});
</script>

<template>
  <!-- Modal mounts only while ui.scanOpen is true. Always renders at
       the app root (App.vue), so the page that launched it never
       unmounts. The slide-up / slide-down is owned by Vue Transition
       and the .scan-modal keyframes below. -->
  <Transition name="scan-modal">
    <div v-if="scanOpen" class="scan-modal bg-white fixed inset-0 z-[100] overflow-y-auto">
      <header
        class="px-5 pb-3 sticky top-0 z-50 bg-white flex items-center justify-between"
        style="padding-top: max(0.75rem, env(safe-area-inset-top))"
      >
        <button
          type="button"
          class="w-9 h-9 rounded-full grid place-items-center text-cui-ink hover:bg-cui-panel transition-colors"
          aria-label="Close"
          @click="close"
        >
          <IconX :size="18" />
        </button>
        <h1 class="text-base font-bold text-cui-ink">Scan measurements</h1>
        <!-- Back-to-step nav hides once results land. Going back would
           drop the estimate; the user can't undo that without re-running
           the scan, so we remove the option from the chrome. They can
           still bail via the X (with a warning) or tap "Re-scan" inside
           the result panel for an explicit reset. -->
        <button
          v-if="step > 1 && !estimate"
          type="button"
          class="w-9 h-9 rounded-full grid place-items-center text-cui-ink hover:bg-cui-panel transition-colors"
          aria-label="Previous step"
          @click="back"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <span v-else class="w-9 h-9" />
      </header>

      <!-- Drop the STEP X OF Y caption, the progress bar above the title
         already conveys that. Titles tightened to text-base + bold; the
         display-font 2xl was overkill for a modal heading. -->
      <FullScreenStep :current="step" :total="TOTAL_STEPS">
        <template #title>
          <h1 v-if="step === 1" class="text-base font-bold text-cui-ink mb-3 text-center">
            How tall are you?
          </h1>
          <h1
            v-else-if="step === 2 && !estimate"
            class="text-base font-bold text-cui-ink mb-3 text-center"
          >
            Snap a full-body photo
          </h1>
          <h1 v-else class="text-base font-bold text-cui-ink mb-3 text-center">
            Verify the estimates
          </h1>
        </template>

        <!-- ─── Step 1: height (redesigned entry) ─── -->
        <div v-if="step === 1" class="grid gap-5">
          <!-- Hero stat. Big number, big label. Tapping anywhere on the
             card focuses the input below; the input renders compact but
             the user reads the BIG number as they type. -->
          <label
            class="block bg-cui-ink text-white rounded-card px-5 py-6 relative overflow-hidden cursor-text"
            @click="heightInputEl?.focus()"
          >
            <!-- Title row. "Your height" left, unit + switch icon right
               (text-only, no background pill, no chip). Tap the row
               (text or icon) to swap units. -->
            <div class="flex items-center justify-between gap-3">
              <span class="text-[10px] font-bold tracking-[0.25em] uppercase text-white/55">
                Your height
              </span>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 text-white/85 hover:text-white transition-colors leading-none"
                :aria-label="`Switch to ${unit === 'cm' ? 'inches' : 'centimetres'}`"
                @click.stop="toggleUnit"
              >
                <span class="text-xs font-bold uppercase tracking-wider leading-none">{{
                  unit
                }}</span>
                <svg
                  viewBox="0 0 24 24"
                  class="w-3.5 h-3.5 fill-none stroke-current block"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <!-- Symmetric two-way arrow: tracks centered on y=12,
                     so the glyph's visual centre matches the text
                     baseline cleanly. -->
                  <polyline points="17 3 21 7 17 11" />
                  <path d="M3 7h18" />
                  <polyline points="7 13 3 17 7 21" />
                  <path d="M21 17H3" />
                </svg>
              </button>
            </div>

            <!-- Number row. Big input on the left, ↑ and ↓ stacked on
               the right. No pill backgrounds, just filled triangle
               glyphs. -->
            <div class="flex items-center gap-3 mt-3">
              <input
                ref="heightInputEl"
                v-model="heightInput"
                type="number"
                :placeholder="unit === 'cm' ? '170' : '67'"
                inputmode="decimal"
                class="bg-transparent text-white font-display text-5xl font-bold tabular-nums flex-1 min-w-0 focus:outline-none placeholder:text-white/25 caret-white"
                :aria-label="`Height in ${unit === 'cm' ? 'centimetres' : 'inches'}`"
              />
              <div class="flex flex-col shrink-0">
                <button
                  type="button"
                  class="w-8 h-8 grid place-items-center text-white/85 hover:text-white transition-colors active:scale-90"
                  :aria-label="`Increase by ${HEIGHT_STEP} ${unit}`"
                  @click.stop="nudgeHeight(HEIGHT_STEP)"
                >
                  <!-- Filled up triangle -->
                  <svg viewBox="0 0 24 24" class="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M12 6 4 18h16z" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="w-8 h-8 grid place-items-center text-white/85 hover:text-white transition-colors active:scale-90"
                  :aria-label="`Decrease by ${HEIGHT_STEP} ${unit}`"
                  @click.stop="nudgeHeight(-HEIGHT_STEP)"
                >
                  <!-- Filled down triangle -->
                  <svg viewBox="0 0 24 24" class="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M12 18 4 6h16z" />
                  </svg>
                </button>
              </div>
            </div>

            <span class="text-[11px] text-white/55 mt-3 block">
              We use this to scale every measurement from your photo.
            </span>

            <!-- Doodle: subtle ruler-tick pattern on the right edge to
               sell the measurement theme without competing with the
               number. White at low opacity. -->
            <svg
              class="absolute -right-2 top-0 bottom-0 h-full w-12 text-white/10 pointer-events-none"
              viewBox="0 0 48 200"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <g stroke="currentColor" stroke-width="1.5">
                <line
                  v-for="i in 20"
                  :key="`t-${i}`"
                  :x1="20 + (i % 2 ? 0 : 8)"
                  :y1="i * 10"
                  x2="48"
                  :y2="i * 10"
                />
              </g>
            </svg>
          </label>

          <span
            v-if="heightInput && !heightValid"
            class="text-xs text-cui-err font-medium flex items-center gap-1.5"
          >
            <svg
              viewBox="0 0 24 24"
              class="w-4 h-4 fill-none stroke-current"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="8" x2="12" y2="13" />
              <circle cx="12" cy="17" r="0.5" fill="currentColor" />
            </svg>
            Use a realistic height ({{ unit === 'cm' ? '100–230 cm' : '39–91 in' }}).
          </span>

          <!-- What-to-expect: three quick beats so the user knows what's
             coming. Pulled out of the previous wall-of-text. -->
          <div class="grid gap-2.5">
            <div class="flex items-start gap-3">
              <span
                class="w-7 h-7 rounded-full bg-cui-panel grid place-items-center text-xs font-bold text-cui-ink shrink-0"
                >1</span
              >
              <div class="text-[12px] text-cui-body leading-snug pt-0.5">
                <span class="font-bold text-cui-ink">Height + photo.</span> Snap a full-body shot or
                pick one from your camera roll.
              </div>
            </div>
            <div class="flex items-start gap-3">
              <span
                class="w-7 h-7 rounded-full bg-cui-panel grid place-items-center text-xs font-bold text-cui-ink shrink-0"
                >2</span
              >
              <div class="text-[12px] text-cui-body leading-snug pt-0.5">
                <span class="font-bold text-cui-ink">We scan it on device.</span>
                No upload. The photo never leaves your phone.
              </div>
            </div>
            <div class="flex items-start gap-3">
              <span
                class="w-7 h-7 rounded-full bg-cui-panel grid place-items-center text-xs font-bold text-cui-ink shrink-0"
                >3</span
              >
              <div class="text-[12px] text-cui-body leading-snug pt-0.5">
                <span class="font-bold text-cui-ink">Review + save.</span> Every value lands
                editable, so you can verify before tailors see it.
              </div>
            </div>
          </div>

          <!-- Soft privacy reassurance. Smaller now since the body-step
             illustrates the same point. -->
          <div class="flex items-center gap-2 text-[11px] text-cui-mute">
            <svg
              viewBox="0 0 24 24"
              class="w-3.5 h-3.5 fill-none stroke-current"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 018 0v3" />
            </svg>
            <span>Photo stays on your device. Only the measurements are saved.</span>
          </div>
        </div>

        <!-- ─── Step 2: image ─── -->
        <div v-else-if="step === 2" class="grid gap-4">
          <!-- Hidden file input lives outside the empty / preview
             branches so it stays mounted regardless of which state is
             showing. The swap button on the preview re-uses the same
             input to open the system picker; onFile replaces the
             current image cleanly. -->
          <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFile" />
          <div v-if="!imageUrl" class="grid gap-3">
            <!-- Compact picker tile. Used to be a full 3:4 dropzone that
               dominated the viewport before the user had even chosen a
               photo; now it's a short ~150px row that lets the
               guidance card below breathe. Sized to read as a CTA, not
               as a placeholder for a hero. -->
            <button
              type="button"
              class="w-full h-[148px] bg-cui-panel hover:bg-cui-panel rounded-card border-2 border-dashed border-cui-line grid place-items-center text-center px-6 transition-colors"
              @click="pickFile"
            >
              <div>
                <div
                  class="w-11 h-11 mx-auto rounded-full bg-cui-ink text-white grid place-items-center mb-2.5"
                >
                  <svg
                    viewBox="0 0 24 24"
                    class="w-5 h-5 fill-none stroke-current"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path
                      d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
                    />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                </div>
                <div class="text-sm font-bold text-cui-ink">Pick or shoot a photo</div>
                <div class="text-[11px] text-cui-mute mt-1">JPG or PNG, full body in frame</div>
              </div>
            </button>
            <!-- No `capture` attribute on the input above. On iOS,
               including `capture` (even with `capture="user"`)
               collapses the picker straight to the camera with no
               option to choose an existing photo. Omitting it gives
               the standard "Photo Library / Take Photo / Choose File"
               action sheet, what we want, since the user often wants
               to pick a pre-shot photo where the lighting + pose are
               right, not retake on the spot. -->
          </div>

          <!-- Image card. Sizes to the natural aspect ratio of the photo
             (`width: fit-content` + `mx-auto`) so the overlays sit on
             the actual image bounds, not the full-width column. Without
             that, the silhouette mask stretched across any side
             padding and the edge highlight drifted off the body. -->
          <div
            v-else
            class="scan-canvas relative bg-cui-panel rounded-card overflow-hidden mx-auto"
            :class="{ 'is-complete': !!estimate }"
            style="width: fit-content; max-width: 100%"
          >
            <img :src="imageUrl" alt="Your scan photo" class="block max-w-full scan-canvas-img" />

            <!-- Scanning overlay. Plays only while the estimator runs.
               Once the segmenter has produced a mask, the inner
               .scan-clip layer applies it as a CSS mask-image, so the
               scan line, glow, and grid visually hug the body
               silhouette ("chromakey" effect) instead of filling the
               rectangle. Wrapped in a Vue Transition so the overlay
               fades out on completion instead of snapping off mid-
               shrink. -->
            <!-- HUD variant (the original cyan-grid + sweep-line + corner
               reticles look). Kept around so we can A/B against the
               soft variant by flipping the SCAN_EFFECT constant. -->
            <Transition v-if="SCAN_EFFECT === 'hud'" name="scan-overlay-fade">
              <div
                v-if="estimating"
                class="absolute inset-0 pointer-events-none scan-overlay"
                :class="{ 'has-mask': !!maskDataUrl, 'is-complete': scanStatus === 'complete' }"
                aria-hidden="true"
              >
                <div
                  class="absolute inset-0 scan-clip"
                  :style="
                    maskDataUrl
                      ? {
                          '--scan-mask': `url(${maskDataUrl})`,
                        }
                      : undefined
                  "
                >
                  <div class="scan-grid" />
                  <div class="scan-glow" />
                  <div class="scan-line" />
                </div>
                <span class="scan-corner scan-corner--tl" />
                <span class="scan-corner scan-corner--tr" />
                <span class="scan-corner scan-corner--bl" />
                <span class="scan-corner scan-corner--br" />
              </div>
            </Transition>

            <!-- Soft variant. A single soft indigo glow that stays put
               over the silhouette and gently breathes, no slide,
               no grid, no scan-line. A subtle inner highlight
               breathes on a counter-rhythm so the motion reads as
               living rather than mechanical, but neither layer
               travels. Reads as "we're looking at you" through
               quiet presence, not motion. -->
            <Transition v-else name="scan-overlay-fade">
              <div
                v-if="estimating"
                class="absolute inset-0 pointer-events-none scan-soft-overlay"
                :class="{ 'has-mask': !!maskDataUrl }"
                aria-hidden="true"
              >
                <div
                  class="absolute inset-0 scan-soft-clip"
                  :style="maskDataUrl ? { '--scan-mask': `url(${maskDataUrl})` } : undefined"
                >
                  <div class="scan-soft-wash" />
                  <div class="scan-soft-core" />
                </div>
              </div>
            </Transition>

            <!-- Persistent subject highlight, EDGE ONLY, static.
               A thin cyan outline along the silhouette via SVG
               feMorphology + feComposite (dilate by 1px, subtract
               original → edge band, recolour cyan). No rotating
               sweep, that was a per-frame conic-gradient + mask +
               drop-shadow composite that pinned the GPU on mobile
               after the scan finished. The static outline alone
               already reads as "we locked on" without the lag. -->
            <Transition name="scan-highlight-fade">
              <div
                v-if="estimate && maskDataUrl"
                class="absolute inset-0 pointer-events-none scan-highlight"
                aria-hidden="true"
              >
                <svg class="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                  <defs>
                    <filter id="scan-edge-filter" x="-10%" y="-10%" width="120%" height="120%">
                      <feMorphology
                        operator="dilate"
                        radius="1"
                        in="SourceGraphic"
                        result="dilated"
                      />
                      <feComposite
                        in="dilated"
                        in2="SourceGraphic"
                        operator="out"
                        result="edgeBand"
                      />
                      <feGaussianBlur in="edgeBand" stdDeviation="0.5" result="softBand" />
                      <feFlood flood-color="#00E5FF" flood-opacity="0.95" result="cyan" />
                      <feComposite in="cyan" in2="softBand" operator="in" />
                    </filter>
                  </defs>
                  <image
                    :href="maskDataUrl"
                    width="100%"
                    height="100%"
                    preserveAspectRatio="none"
                    filter="url(#scan-edge-filter)"
                  />
                </svg>
              </div>
            </Transition>

            <button
              v-if="!estimating && !estimate"
              type="button"
              class="absolute top-3 right-3 w-8 h-8 rounded-full bg-ink-1/80 text-white grid place-items-center"
              aria-label="Swap photo"
              @click="pickFile"
            >
              <!-- Two-way arrow icon, signals "swap / pick a different
                 photo" rather than "delete", which is what the X read
                 as. The action is the same (clears the current image
                 so the picker tile renders again). -->
              <svg
                viewBox="0 0 24 24"
                class="w-4 h-4 fill-none stroke-current"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <polyline points="17 1 21 5 17 9" />
                <path d="M3 11V9a4 4 0 014-4h14" />
                <polyline points="7 23 3 19 7 15" />
                <path d="M21 13v2a4 4 0 01-4 4H3" />
              </svg>
            </button>
          </div>

          <!-- Progress section. Visible the moment a scan kicks off and
             stays through the post-scan beat (so the user sees the bar
             land at 100% and turn green before the canvas shrinks). -->
          <div v-if="estimating || estimate" class="grid gap-2">
            <div class="flex items-center justify-between text-[11px]">
              <span class="font-bold text-cui-body">
                {{ statusLabel }}
              </span>
              <span class="text-cui-mute font-bold tabular-nums">{{ progressPct }}%</span>
            </div>
            <div class="h-1.5 bg-cui-line rounded-full overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-500 ease-out"
                :class="estimate ? 'bg-cui-ok scan-progress-complete' : 'bg-cui-accent'"
                :style="{ width: `${progressPct}%` }"
              />
            </div>
          </div>

          <!-- Capture guidance. Hidden once the scan completes, the
             review list takes that space. -->
          <!-- Capture hint. Pre-decision guidance only, once a photo
             is picked, this block hides so the screen focuses on the
             actual image + estimate CTA. If the scan comes back rough,
             the retake-advice callout further down spells out the
             same tips. -->
          <div
            v-if="!imageUrl && !estimating && !estimate"
            class="bg-cui-panel rounded-btn px-4 py-3 grid gap-1.5 text-[12px] text-cui-body leading-relaxed"
          >
            <span class="font-bold text-cui-ink">For a clean read</span>
            <span>• Full body in frame, head to feet</span>
            <span>• Facing the camera, arms slightly out</span>
            <span>• Fitted clothing, plain background, good light</span>
          </div>

          <!-- Scan failed. Bold red card with an icon and a retry CTA,
             so the user sees an unmistakable "something went wrong,
             here's what to do" instead of a quiet footnote that
             could be mistaken for a tip. -->
          <div
            v-if="estimateError"
            class="bg-red-50 border border-red-200 rounded-card px-4 py-3.5 grid gap-3"
            role="alert"
          >
            <div class="flex items-start gap-2.5">
              <svg
                viewBox="0 0 24 24"
                class="w-5 h-5 fill-none stroke-red-600 mt-0.5 shrink-0"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <div class="flex-1 min-w-0">
                <p class="text-[13px] font-bold text-red-700">Scan failed</p>
                <p class="text-[12px] text-red-700/90 mt-1 leading-snug">
                  {{ estimateError }}
                </p>
              </div>
            </div>
            <div class="flex gap-2 pl-7">
              <button
                type="button"
                class="text-[12px] font-bold text-red-700 hover:text-red-800 transition-colors underline underline-offset-2"
                @click="
                  estimateError = null;
                  if (imageFile) void runEstimate();
                "
              >
                Try again
              </button>
              <button
                type="button"
                class="text-[12px] font-bold text-cui-mute hover:text-cui-body transition-colors underline underline-offset-2"
                @click="pickFile"
              >
                Use a different photo
              </button>
            </div>
          </div>

          <!-- Result list. Drops in below the shrunk canvas via Vue
             Transition, fade + slide-up so it reads as "results
             arriving" rather than "a new screen swapped in." Grouped
             into body-region tabs that mirror the manual measurement
             edit page, so the user moves between the two surfaces
             without re-learning anything. -->
          <Transition name="results-drop">
            <div v-if="estimate" class="grid gap-3">
              <div class="flex items-center justify-between">
                <p class="text-[13px] text-cui-body leading-relaxed flex-1 pr-3">
                  <span class="font-bold text-cui-ink">{{ zoneList.length }} values detected.</span>
                  Verify each before saving.
                </p>
                <button
                  type="button"
                  class="text-xs font-semibold text-cui-accent hover:text-cui-accent-deep transition-colors shrink-0 underline underline-offset-2"
                  @click="rescan"
                >
                  Re-scan
                </button>
              </div>

              <!-- Retake advice. Surfaces when more than half the
                 detected zones came back low-confidence, the photo
                 or pose is usually the limiter. Coral-tinted card so
                 it reads as a soft warning, with a direct "swap
                 photo" CTA that re-opens the picker without nuking
                 the whole flow. -->
              <div
                v-if="shouldAdviseRetake"
                class="bg-cui-err/5 border border-cui-err/30 rounded-card px-4 py-3 grid gap-2"
              >
                <div class="flex items-start gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    class="w-4 h-4 fill-none stroke-cui-err mt-0.5 shrink-0"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <line x1="12" y1="8" x2="12" y2="13" />
                    <circle cx="12" cy="17" r="0.5" fill="currentColor" />
                  </svg>
                  <div class="flex-1 min-w-0">
                    <p class="text-xs font-bold text-cui-err">
                      {{ lowConfidenceCount }} of {{ zoneList.length }} values are low-confidence
                    </p>
                    <p class="text-[11.5px] text-cui-body leading-snug mt-1">
                      For tighter numbers, retake with a plain background, full body in frame, arms
                      slightly out, and good even lighting.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  class="self-start text-xs font-semibold text-cui-err hover:text-cui-err/80 transition-colors underline underline-offset-2"
                  @click="pickFile"
                >
                  Swap photo and re-scan
                </button>
              </div>

              <!-- Body-region tabs. Same pattern + visual treatment as
                 the manual measurement page so the surfaces feel
                 unified. Tab strip is horizontally scrollable so
                 every region label fits. -->
              <nav
                class="bg-white border-b border-cui-line flex gap-1.5 overflow-x-auto no-scrollbar -mx-5 px-5"
                aria-label="Body region"
              >
                <button
                  v-for="g in resultGroups"
                  :key="g.group"
                  type="button"
                  :class="[
                    'shrink-0 px-3 py-2.5 text-[12px] font-bold whitespace-nowrap border-b-2 transition-colors',
                    activeResultGroup === g.group
                      ? 'border-cui-accent text-cui-accent'
                      : 'border-transparent text-cui-mute hover:text-cui-body',
                  ]"
                  @click="activeResultGroup = g.group"
                >
                  {{ g.label }}
                  <span class="text-[10px] text-cui-mute font-normal ml-1 tabular-nums">
                    {{ g.rows.length }}
                  </span>
                </button>
              </nav>

              <ul class="bg-white rounded-card border border-cui-line divide-y divide-cui-line/60">
                <li
                  v-for="row in activeResultRows"
                  :key="row.zone"
                  class="px-4 py-3 flex items-center gap-3"
                >
                  <span
                    :class="[
                      'w-1.5 h-1.5 rounded-full shrink-0',
                      row.confidence === 'high' ? 'bg-cui-ok' : 'bg-cui-warn',
                    ]"
                  />
                  <span class="flex-1 text-sm text-cui-ink truncate">{{ row.label }}</span>
                  <span class="text-sm font-bold text-cui-ink tabular-nums">
                    {{ formatLength(row.cm, unit) }}
                  </span>
                  <span
                    v-if="row.confidence === 'low'"
                    class="text-[10px] leading-4 font-medium text-cui-warn bg-cui-warn/10 px-1.5 py-0.5 rounded uppercase tracking-wide"
                    >Verify</span
                  >
                </li>
              </ul>
              <p class="text-[11px] text-cui-mute leading-relaxed">
                Low-confidence values are flagged with a verify badge. They're rough, a tape measure
                beats a photo for these.
              </p>
            </div>
          </Transition>
        </div>
      </FullScreenStep>

      <!-- CTA. Plain filled navy button at the bottom of the modal flow.
         BottomActionBar was the wrong primitive here, its default is a
         gold-bordered pill that's `position: fixed`, so it floated free
         of the modal and overlay'd other components. This button lives
         in the modal's own scroll surface and dismisses cleanly when
         the modal slides down. -->
      <div
        class="px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white border-t border-cui-line"
      >
        <button
          type="button"
          class="w-full bg-cui-accent text-white text-sm font-bold rounded-btn px-5 py-3.5 hover:bg-cui-accent-deep transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="ctaDisabled"
          @click="onCta"
        >
          {{ ctaLabel }}
        </button>
      </div>

      <!-- Unsaved-scan warning. Inline overlay (not AppBottomSheet) so
         it stacks ABOVE the scan modal, the bottom-sheet primitive
         uses z-[60]/[61] which would sit BEHIND the scan modal
         (z-[100]) and never be visible to the user. -->
      <div
        v-if="showLeaveConfirm"
        class="fixed inset-0 z-[110] bg-ink-1/55 flex items-end sm:items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        @click.self="showLeaveConfirm = false"
      >
        <div class="bg-white rounded-card w-full max-w-sm p-5">
          <h2 class="text-base font-bold text-cui-ink">Leave without saving?</h2>
          <p class="text-sm text-cui-body leading-relaxed mt-2">
            Your scanned measurements will be lost if you close this now. Apply them to your
            profile, or close to discard.
          </p>
          <div class="mt-5 flex gap-2.5">
            <button
              type="button"
              class="flex-1 py-3 rounded-full border border-cui-line text-sm font-bold text-cui-body hover:border-ink-2 hover:text-cui-ink transition-colors"
              @click="showLeaveConfirm = false"
            >
              Stay
            </button>
            <button
              type="button"
              class="flex-1 py-3 rounded-full text-sm font-bold text-white bg-red-600 hover:bg-red-700 transition-colors"
              @click="confirmLeave"
            >
              Discard scan
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* Slide-up enter, slide-down leave. Vue Transition hooks own this now
   (was a manual is-closing state + setTimeout, which got wedged the
   second time the modal opened and closed). */
.scan-modal-enter-active {
  transition:
    transform 300ms cubic-bezier(0.32, 0.72, 0, 1),
    opacity 300ms cubic-bezier(0.32, 0.72, 0, 1);
}
.scan-modal-leave-active {
  transition:
    transform 260ms cubic-bezier(0.4, 0, 1, 1),
    opacity 260ms cubic-bezier(0.4, 0, 1, 1);
  pointer-events: none;
}
.scan-modal-enter-from,
.scan-modal-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

/* ── Scan canvas, the image that hosts the scan + shrinks when done.
   The default state lets the image breathe (max-h 60vh). After a
   successful scan the canvas pushes up and shrinks (max-h 220px) so
   the result list dropping in below has room. Bound via the
   `.is-complete` class set by Vue when `estimate` is truthy. */
.scan-canvas {
  transition: transform 520ms cubic-bezier(0.22, 0.61, 0.36, 1);
  /* iOS treats taps on a non-interactive `<img>` as a double-tap-
     zoom gesture by default, which made the canvas appear to
     "zoom out" after the result-drop animation. Disable that
     intent on the whole canvas. */
  touch-action: manipulation;
  -webkit-user-select: none;
  user-select: none;
}
.scan-canvas-img {
  max-height: 60vh;
  transition: max-height 520ms cubic-bezier(0.22, 0.61, 0.36, 1);
  /* The image is purely decorative on this surface, no zoom, no
     pan, no save-image menu. Killing pointer events on it stops
     iOS from intercepting taps as a long-press / zoom intent and
     lets the buttons above it (the swap-photo overlay, the X)
     stay tappable. */
  pointer-events: none;
  -webkit-touch-callout: none;
  -webkit-user-drag: none;
}
.scan-canvas.is-complete .scan-canvas-img {
  max-height: 220px;
}
.scan-canvas.is-complete {
  transform: translateY(-2px);
  box-shadow: 0 1px 0 rgba(15, 14, 12, 0.04);
}

/* Final-state pulse for the progress bar, once full + green, do a
   soft glow tap so the completion reads as celebratory rather than
   flat. */
.scan-progress-complete {
  animation: scan-progress-pulse 900ms ease-out;
}
@keyframes scan-progress-pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(29, 158, 117, 0.55);
  }
  60% {
    box-shadow: 0 0 0 8px rgba(29, 158, 117, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(29, 158, 117, 0);
  }
}

/* Result-list drop-in: fade + slide up 12px after the canvas finishes
   shrinking. Delay matches the canvas transition so the two motions
   sequence cleanly. */
.results-drop-enter-active {
  transition:
    transform 420ms cubic-bezier(0.22, 0.61, 0.36, 1) 120ms,
    opacity 320ms ease-out 120ms;
}
.results-drop-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.results-drop-leave-active {
  transition: opacity 180ms ease-in;
}
.results-drop-leave-to {
  opacity: 0;
}

/* ── Scan overlay, Gemini-style "AI is looking at this" affordance.
   Four layers stacked: a faint grid, a soft vertical glow, a bright
   sweeping line, and HUD corner reticles. The whole overlay sits
   above the photo and pointer-events-none. Once segmentation lands
   the line + glow get clipped to the person mask via CSS mask-image
   so the scan visibly hugs the silhouette. Colour is high-saturation
   cyan (#00E5FF family) so the highlight reads on any photo. */
.scan-overlay {
  background: linear-gradient(180deg, rgba(0, 229, 255, 0.1), rgba(0, 229, 255, 0));
  mix-blend-mode: screen;
  /* Containment context so inner animations can size against the
     overlay's actual height via `cqh`. Lets .scan-line sweep with
     `transform: translateY(calc(100cqh - 2.5px))` instead of
     animating `top`, which kept repainting a huge box-shadow on
     every frame. cqh is supported in Chrome 105+ / Safari 16+ /
     Firefox 110+, safe across the user base. */
  container-type: size;
}

/* While a mask is available, clip the inner layers to the person
   silhouette via `mask-image`. The `--scan-mask` var is set inline by
   Vue when the provider emits the segment-done event. Once the mask
   is applied, the clip layer also gets a bright "lock-on" flash -
   a brief brightness bump + scale tick, so the chromakey arrival
   reads dramatically rather than subtly. */
.scan-clip {
  -webkit-mask-image: var(--scan-mask, none);
  mask-image: var(--scan-mask, none);
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}
.scan-overlay.has-mask .scan-clip {
  animation: scan-lockon 600ms cubic-bezier(0.22, 0.61, 0.36, 1);
}
.scan-overlay.has-mask .scan-line {
  background: linear-gradient(90deg, transparent 0%, rgba(220, 255, 255, 1) 50%, transparent 100%);
  box-shadow:
    0 0 28px rgba(0, 229, 255, 1),
    0 0 56px rgba(0, 229, 255, 0.9);
}
@keyframes scan-lockon {
  0% {
    filter: brightness(1.8) saturate(1.6);
    transform: scale(1.02);
  }
  100% {
    filter: brightness(1) saturate(1);
    transform: scale(1);
  }
}

/* Overlay fade-out on completion. Without this, the corner reticles +
   line snap off the moment estimating flips false, which fights the
   canvas shrink. With it, the overlay dissolves smoothly as the image
   resizes. */
.scan-overlay-fade-leave-active {
  transition: opacity 320ms ease-out;
}
.scan-overlay-fade-leave-to {
  opacity: 0;
}

/* Persistent subject highlight, EDGE ONLY, static.
   The SVG inside paints the thin cyan edge band via feMorphology
   + feComposite. No drop-shadow filter on this wrapper (mobile
   GPUs were re-blurring the filter every frame even though the
   element itself doesn't animate), no rotating conic sweep, no
   mix-blend-mode. Just the static outline, reads as "locked on"
   without the per-frame composite cost. */
.scan-highlight-fade-enter-active {
  transition: opacity 420ms ease-out;
}
.scan-highlight-fade-leave-active {
  transition: opacity 220ms ease-in;
}
.scan-highlight-fade-enter-from,
.scan-highlight-fade-leave-to {
  opacity: 0;
}

.scan-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(0, 229, 255, 0.32) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0, 229, 255, 0.32) 1px, transparent 1px);
  background-size: 32px 32px;
  /* Parent `.scan-overlay` already has mix-blend-mode: screen, so
     each inner layer doesn't need its own blend pass, that was
     stacking three separate compositing operations per frame.
     Dropping inner blends keeps the luminous wash from the parent
     and removes the bottleneck that was dropping frames on mobile
     once the mask-image also kicked in. */
  opacity: 0.6;
  animation: scan-grid-fade 2.4s ease-in-out infinite;
}

.scan-glow {
  position: absolute;
  inset: -10% 0;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(0, 229, 255, 0) 30%,
    rgba(0, 229, 255, 0.5) 50%,
    rgba(0, 229, 255, 0) 70%,
    transparent 100%
  );
  background-size: 100% 200%;
  background-repeat: no-repeat;
  animation: scan-glow-sweep 2.4s ease-in-out infinite;
}

.scan-line {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 2.5px;
  background: linear-gradient(90deg, transparent 0%, rgba(220, 250, 255, 1) 50%, transparent 100%);
  box-shadow:
    0 0 22px rgba(0, 229, 255, 1),
    0 0 44px rgba(0, 229, 255, 0.8);
  animation: scan-line-sweep 2.4s ease-in-out infinite;
  /* Transform is GPU-only, the line + its box-shadow get
     rasterised to a layer once, then translated each frame. Was
     `top` animation which forced the browser to repaint the giant
     blur radius shadow on every frame. */
  will-change: transform;
}

.scan-corner {
  position: absolute;
  width: 22px;
  height: 22px;
  border-color: rgba(220, 250, 255, 1);
  border-style: solid;
  border-width: 0;
  filter: drop-shadow(0 0 8px rgba(0, 229, 255, 0.95));
  animation: scan-corner-pulse 2.4s ease-in-out infinite;
}
/* Each corner is an L of borders with the OUTSIDE corner rounded
   so the two strokes meet on a curve instead of a sharp 90°. The
   radius is chosen so the curve takes up roughly half the bracket
  , small enough that the L still reads as a corner mark, big
   enough to read as a deliberate soft arc. */
.scan-corner--tl {
  top: 12px;
  left: 12px;
  border-top-width: 2px;
  border-left-width: 2px;
  border-top-left-radius: 12px;
}
.scan-corner--tr {
  top: 12px;
  right: 12px;
  border-top-width: 2px;
  border-right-width: 2px;
  border-top-right-radius: 12px;
}
.scan-corner--bl {
  bottom: 12px;
  left: 12px;
  border-bottom-width: 2px;
  border-left-width: 2px;
  border-bottom-left-radius: 12px;
}
.scan-corner--br {
  bottom: 12px;
  right: 12px;
  border-bottom-width: 2px;
  border-right-width: 2px;
  border-bottom-right-radius: 12px;
}

@keyframes scan-line-sweep {
  /* Sweep via translate against the parent's container height
     (cqh) so the line stops at the actual bottom edge regardless
     of how tall the image is. translate keeps the line + its
     box-shadow on a GPU layer (no per-frame repaint). */
  0% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, calc(100cqh - 2.5px), 0);
  }
  100% {
    transform: translate3d(0, 0, 0);
  }
}
@keyframes scan-glow-sweep {
  0% {
    background-position: 0% 0%;
  }
  50% {
    background-position: 0% 100%;
  }
  100% {
    background-position: 0% 0%;
  }
}
@keyframes scan-grid-fade {
  0%,
  100% {
    opacity: 0.25;
  }
  50% {
    opacity: 0.55;
  }
}
@keyframes scan-corner-pulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

/* ── Soft scan variant ────────────────────────────────────────────────
   Calm alternative to the HUD effect. Two layers:
     1. .scan-soft-wash, a slow ambient breathing wash of soft indigo
        + cream over the silhouette. No grid, no edges; reads as the
        body being gently lit from within.
     2. .scan-soft-ribbon, a wide, heavily-blurred shimmer band
        drifting diagonally across the masked area. One band, slow,
        soft, like silk catching light, not a CRT scanline.
   Both layers are clipped to the segmentation mask once it arrives;
   before the mask, they fill the rectangle softly. No corner
   reticles, no flicker, no sharp transitions. */
.scan-soft-overlay {
  /* Subtle warm bloom over the whole photo. Strengthens once the
     mask is in by the clipped layers; before that, this stays as
     ambient seasoning so the run reads as "something's happening". */
  background: linear-gradient(180deg, rgba(129, 140, 248, 0.06), rgba(129, 140, 248, 0));
  mix-blend-mode: screen;
}

.scan-soft-clip {
  -webkit-mask-image: var(--scan-mask, none);
  mask-image: var(--scan-mask, none);
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}

/* Ambient warm-wash that breathes in and out over ~3.5s. Radial
   gradient sits centred on the silhouette and breathes via
   transform: scale + opacity. The softness comes from the
   gradient stops themselves, no `filter: blur()`, because filter
   blur + mask-image on the parent stalls the keyframe ticker on
   most browsers (the masked subtree gets composited to a separate
   layer and the blur recomputation skips frames). Pure transform
   + opacity stay on the GPU and tick smoothly inside the mask. */
.scan-soft-wash {
  position: absolute;
  inset: -10%;
  background: radial-gradient(
    ellipse at 50% 45%,
    rgba(255, 224, 165, 0.7) 0%,
    rgba(255, 210, 150, 0.45) 25%,
    rgba(255, 200, 140, 0.18) 55%,
    rgba(255, 200, 140, 0) 100%
  );
  mix-blend-mode: screen;
  animation: scan-soft-breathe 3.5s ease-in-out infinite;
  transform-origin: 50% 50%;
  will-change: transform, opacity;
}

/* Inner cream highlight breathing on a counter-rhythm. Smaller +
   brighter than the wash; sits on the body's upper torso so the
   light reads as catching the chest. Same transform-+-opacity
   recipe as the wash so it stays GPU-safe inside the mask. */
.scan-soft-core {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse 55% 40% at 50% 38%,
    rgba(255, 252, 240, 0.55) 0%,
    rgba(255, 240, 200, 0.25) 40%,
    rgba(255, 240, 200, 0) 100%
  );
  mix-blend-mode: screen;
  animation: scan-soft-core-pulse 2.6s ease-in-out infinite;
  transform-origin: 50% 40%;
  will-change: transform, opacity;
}

@keyframes scan-soft-breathe {
  0%,
  100% {
    opacity: 0.55;
    transform: scale(0.94);
  }
  50% {
    opacity: 1;
    transform: scale(1.08);
  }
}

@keyframes scan-soft-core-pulse {
  0%,
  100% {
    opacity: 0.4;
    transform: scale(0.9);
  }
  50% {
    opacity: 0.9;
    transform: scale(1.06);
  }
}
</style>

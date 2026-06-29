<script setup lang="ts">
// Photo-based measurement scan. Slide-up modal with three steps:
//
//   1. Guidance + height — required scale reference; the brief allows
//      this to be one-shot (not stored) so we keep it in component
//      state and discard it when the flow unmounts.
//   2. Capture — upload or shoot a full-body photo. Lives in memory
//      only (object URL revoked on unmount, ImageBitmap closed after
//      inference). Never uploaded to any server.
//   3. Review — show the estimated zones, let the user confirm and
//      save back to the existing measurement profile.
//
// The actual estimation is hidden behind `getProvider()` from
// `../provider`. Phase 1 uses the deterministic mock; the MediaPipe
// implementation drops in via the same interface with no changes to
// this page.

defineOptions({ name: 'MeasurementScanFlow' });
import { computed, onActivated, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import FullScreenStep from '@/components/layout/FullScreenStep.vue';
import IconX from '@/components/icons/IconX.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import { useMeasurementsStore } from '@/stores/measurements';
import { useUiStore } from '@/stores/ui';
import { ZONES, formatLength } from '@/data/measurement-zones';
import type { MeasurementZone } from '@/types/domain';
import { getProvider, type MeasurementEstimate, type EstimatorProgress } from '../provider';

const route = useRoute();
const router = useRouter();
const store = useMeasurementsStore();
const ui = useUiStore();

const profileId = computed(() => route.params.id as string);
const profile = computed(() => store.byId(profileId.value));
const unit = computed(() => profile.value?.unitPreference ?? 'cm');

// ─── Modal entry/exit animation ────────────────────────────────────
// Mirrors the SewPostCreateFlow / RentalBookingFlow pattern so the
// slide-up reads as the same component family. `:key` rotates on
// activation so the keyframe replays on every KeepAlive re-show.
const CLOSE_MS = 260;
const enterKey = ref(0);
const closing = ref(false);
onActivated(() => {
  enterKey.value++;
  closing.value = false;
});

function close() {
  if (closing.value) return;
  closing.value = true;
  window.setTimeout(() => {
    const hasHistory = window.history.length > 1 && window.history.state?.back != null;
    if (hasHistory) router.back();
    else void router.replace(`/client/profile/measurements/${profileId.value}`);
  }, CLOSE_MS);
}

// ─── Step state ─────────────────────────────────────────────────────
// Two visible steps: height, then scan + review on one surface. Step 2
// owns the entire scan narrative — upload, scan, review, save — so the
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
// image shrinks, and the result list drops in below — all on the same
// surface, so the user feels "the AI actually processed *my* photo."
const estimating = ref(false);
const estimate = ref<MeasurementEstimate | null>(null);
const estimateError = ref<string | null>(null);
// Mask data URL emitted by the provider mid-run (segment-done stage).
// When this is set, the scan overlay layers clip themselves to the
// person silhouette via `mask-image`, so the scan line, glow, and grid
// visibly hug the body instead of filling the whole rectangle.
const maskDataUrl = ref<string | null>(null);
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
  if (!estimate.value) return [] as { zone: MeasurementZone; label: string; cm: number; confidence: 'high' | 'low' }[];
  return ZONES.filter((z) => estimate.value!.measurements[z.zone] != null).map((z) => ({
    zone: z.zone,
    label: z.label,
    cm: estimate.value!.measurements[z.zone] as number,
    confidence: estimate.value!.confidence[z.zone] ?? 'low',
  }));
});

function onProviderProgress(event: EstimatorProgress) {
  if (event.stage === 'segment-done') {
    maskDataUrl.value = event.maskDataUrl;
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
      estimateError.value = "We couldn't pick out a full body in that photo. Try again with a plainer background.";
      progressPct.value = 0;
      scanStatus.value = 'idle';
      estimating.value = false;
      return;
    }
    // Beat 1: green bar + chromakey + corner HUD held visible. The
    // user has to clearly see the bar fill, turn green, and the
    // silhouette highlight — that's the "we actually processed YOUR
    // photo" signal we're selling. estimate stays NULL on this beat
    // so the canvas + result list don't pre-fire.
    scanStatus.value = 'complete';
    progressPct.value = 100;
    await new Promise((r) => setTimeout(r, 900));
    // Beat 2: overlay fades out (Vue Transition handles the 260ms
    // fade), the canvas shrinks, and the result list drops in. Both
    // refs flip on the same tick so Vue batches them and the
    // transitions sequence cleanly via CSS delays.
    estimating.value = false;
    estimate.value = result;
  } catch (err) {
    estimateError.value =
      err instanceof Error && err.message
        ? err.message
        : 'Estimation failed. Check the photo or skip back to manual entry.';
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
    await store.applyEstimatedZones(
      profile.value.id,
      estimate.value.measurements,
      estimate.value.confidence,
    );
    ui.toast(
      `Pre-filled ${zoneList.value.length} measurements, verify each before saving the profile.`,
      'success',
    );
    // Drop the photo immediately — the brief is explicit that we
    // discard it the moment it stops being useful.
    clearImage();
    estimate.value = null;
    void router.replace(`/client/profile/measurements/${profile.value.id}`);
  } catch {
    ui.toast("Couldn't save those values. Try once more or fall back to manual entry.", 'error');
  } finally {
    saving.value = false;
  }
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

// Cleanup: photo + object URL never persist beyond the flow.
onBeforeUnmount(() => {
  clearImage();
  estimate.value = null;
  maskDataUrl.value = null;
});
</script>

<template>
  <div :key="`scan-modal-${enterKey}`" :class="['scan-modal', closing && 'is-closing']">
    <header
      class="px-5 pb-3 sticky top-0 z-50 bg-white flex items-center justify-between"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <button
        type="button"
        class="w-9 h-9 rounded-full grid place-items-center text-ink-1 hover:bg-warm/60 transition-colors"
        aria-label="Close"
        @click="close"
      >
        <IconX :size="18" />
      </button>
      <h1 class="text-base font-bold text-ink-1">Scan measurements</h1>
      <button
        v-if="step > 1"
        type="button"
        class="w-9 h-9 rounded-full grid place-items-center text-ink-1 hover:bg-warm/60 transition-colors"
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

    <FullScreenStep :current="step" :total="TOTAL_STEPS" :label="`STEP ${step} OF ${TOTAL_STEPS}`">
      <template #title>
        <h1 v-if="step === 1" class="font-display text-2xl text-ink-1 mb-3.5">
          How tall are you?
        </h1>
        <h1 v-else-if="step === 2 && !estimate" class="font-display text-2xl text-ink-1 mb-3.5">
          Snap a full-body photo
        </h1>
        <h1 v-else class="font-display text-2xl text-ink-1 mb-3.5">
          Verify the estimates
        </h1>
      </template>

      <!-- ─── Step 1: height ─── -->
      <div v-if="step === 1" class="grid gap-4">
        <p class="text-[13px] text-ink-2 leading-relaxed">
          We use your height to scale every measurement from the photo. Enter it
          in {{ unit === 'cm' ? 'centimetres' : 'inches' }} — accuracy here matters.
        </p>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1.5">
            Your height ({{ unit }})
          </span>
          <input
            v-model="heightInput"
            type="number"
            :placeholder="unit === 'cm' ? 'e.g. 170' : 'e.g. 67'"
            inputmode="decimal"
            class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
          />
          <span
            v-if="heightInput && !heightValid"
            class="text-[11px] text-coral mt-1 block"
          >
            Enter a realistic height (100–230 cm or 39–91 in).
          </span>
        </label>
        <div class="bg-warm/40 rounded-btn px-4 py-3 text-[12px] text-ink-2 leading-relaxed">
          <span class="font-bold text-ink-1 block mb-1">Privacy</span>
          Your photo never leaves this device. We process it in your browser and
          throw it away the moment we're done.
        </div>
      </div>

      <!-- ─── Step 2: image ─── -->
      <div v-else-if="step === 2" class="grid gap-4">
        <div v-if="!imageUrl" class="grid gap-3">
          <button
            type="button"
            class="aspect-[3/4] w-full bg-warm/50 hover:bg-warm rounded-card border-2 border-dashed border-line grid place-items-center text-center px-6 transition-colors"
            @click="pickFile"
          >
            <div>
              <div class="w-12 h-12 mx-auto rounded-full bg-navy-1 text-gold grid place-items-center mb-3">
                <svg
                  viewBox="0 0 24 24"
                  class="w-5 h-5 fill-none stroke-current"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </div>
              <div class="text-sm font-bold text-ink-1">Tap to pick or shoot a photo</div>
              <div class="text-[11px] text-ink-3 mt-1">JPG or PNG, full body in frame</div>
            </div>
          </button>
          <!-- No `capture` attribute. On iOS, including `capture` (even
               with `capture="user"`) collapses the picker straight to
               the camera with no option to choose an existing photo.
               Omitting it gives the standard "Photo Library / Take
               Photo / Choose File" action sheet, which is what we
               want — the user often wants to pick a pre-shot photo
               where the lighting + pose are right, not retake on the
               spot. -->
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="onFile"
          />
        </div>

        <!-- Image card. Sizes to the natural aspect ratio of the photo
             (`width: fit-content` + `mx-auto`) so the overlays sit on
             the actual image bounds, not the full-width column. Without
             that, the silhouette mask stretched across any side
             padding and the edge highlight drifted off the body. -->
        <div
          v-else
          class="scan-canvas relative bg-warm rounded-card overflow-hidden mx-auto"
          :class="{ 'is-complete': !!estimate }"
          style="width: fit-content; max-width: 100%;"
        >
          <img
            :src="imageUrl"
            alt="Your scan photo"
            class="block max-w-full scan-canvas-img"
          />

          <!-- Scanning overlay. Plays only while the estimator runs.
               Once the segmenter has produced a mask, the inner
               .scan-clip layer applies it as a CSS mask-image, so the
               scan line, glow, and grid visually hug the body
               silhouette ("chromakey" effect) instead of filling the
               rectangle. Wrapped in a Vue Transition so the overlay
               fades out on completion instead of snapping off mid-
               shrink. -->
          <Transition name="scan-overlay-fade">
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

          <!-- Persistent subject highlight — EDGE ONLY, no body fill.
               SVG runs the mask through a feMorphology + feComposite
               chain to extract the ~3px band just outside the original
               silhouette, recolours it cyan, and softens it with a
               Gaussian blur. The body itself stays untouched so the
               user can read the photo while the outline keeps the
               "AI locked on" signal alive through review. -->
          <Transition name="scan-highlight-fade">
            <svg
              v-if="estimate && maskDataUrl"
              class="absolute inset-0 w-full h-full pointer-events-none scan-highlight"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <filter id="scan-edge-filter" x="-10%" y="-10%" width="120%" height="120%">
                  <!-- Dilate the silhouette by 3px to grow it slightly -->
                  <feMorphology operator="dilate" radius="3" in="SourceGraphic" result="dilated" />
                  <!-- Subtract the original silhouette → just the edge band remains -->
                  <feComposite in="dilated" in2="SourceGraphic" operator="out" result="edgeBand" />
                  <!-- Soften the band into a glow -->
                  <feGaussianBlur in="edgeBand" stdDeviation="1.4" result="softBand" />
                  <!-- Flood with cyan and clip to the softened band -->
                  <feFlood flood-color="#00E5FF" flood-opacity="1" result="cyan" />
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
          </Transition>

          <button
            v-if="!estimating && !estimate"
            type="button"
            class="absolute top-3 right-3 w-8 h-8 rounded-full bg-ink-1/80 text-white grid place-items-center"
            aria-label="Remove photo"
            @click="clearImage"
          >
            <IconX :size="14" />
          </button>
        </div>

        <!-- Progress section. Visible the moment a scan kicks off and
             stays through the post-scan beat (so the user sees the bar
             land at 100% and turn green before the canvas shrinks). -->
        <div v-if="estimating || estimate" class="grid gap-2">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-bold tracking-wider uppercase text-ink-2">
              {{ statusLabel }}
            </span>
            <span class="text-ink-3 font-bold tabular-nums">{{ progressPct }}%</span>
          </div>
          <div class="h-1.5 bg-line rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-500 ease-out"
              :class="estimate ? 'bg-teal scan-progress-complete' : 'bg-navy-1'"
              :style="{ width: `${progressPct}%` }"
            />
          </div>
        </div>

        <!-- Capture guidance. Hidden once the scan completes — the
             review list takes that space. -->
        <div
          v-if="!estimating && !estimate"
          class="bg-warm/40 rounded-btn px-4 py-3 grid gap-1.5 text-[12px] text-ink-2 leading-relaxed"
        >
          <span class="font-bold text-ink-1">For a clean read</span>
          <span>• Full body in frame, head to feet</span>
          <span>• Facing the camera, arms slightly out</span>
          <span>• Fitted clothing, plain background, good light</span>
        </div>

        <div
          v-if="estimateError"
          class="bg-coral/10 border border-coral/30 rounded-btn px-4 py-3 text-[12px] text-coral leading-relaxed"
        >
          {{ estimateError }}
        </div>

        <!-- Result list. Drops in below the shrunk canvas via Vue
             Transition — fade + slide-up so it reads as "results
             arriving" rather than "a new screen swapped in." -->
        <Transition name="results-drop">
          <div v-if="estimate" class="grid gap-3">
            <div class="flex items-center justify-between">
              <p class="text-[13px] text-ink-2 leading-relaxed flex-1 pr-3">
                <span class="font-bold text-ink-1">{{ zoneList.length }} values detected.</span>
                Verify each before saving.
              </p>
              <button
                type="button"
                class="text-[11px] font-bold text-navy-1 hover:text-gold-dark transition-colors shrink-0 underline underline-offset-2"
                @click="rescan"
              >
                Re-scan
              </button>
            </div>
            <ul class="bg-white rounded-card border border-line divide-y divide-line/60">
              <li
                v-for="row in zoneList"
                :key="row.zone"
                class="px-4 py-3 flex items-center gap-3"
              >
                <span
                  :class="[
                    'w-1.5 h-1.5 rounded-full shrink-0',
                    row.confidence === 'high' ? 'bg-teal' : 'bg-gold',
                  ]"
                />
                <span class="flex-1 text-sm text-ink-1 truncate">{{ row.label }}</span>
                <span class="text-sm font-bold text-ink-1 tabular-nums">
                  {{ formatLength(row.cm, unit) }}
                </span>
                <span
                  v-if="row.confidence === 'low'"
                  class="text-[9px] font-bold text-gold-dark bg-gold-light px-1.5 py-0.5 rounded uppercase tracking-wider"
                >Verify</span>
              </li>
            </ul>
            <p class="text-[11px] text-ink-3 leading-relaxed">
              Low-confidence values are flagged with a verify badge. They're rough,
              a tape measure beats a photo for these.
            </p>
          </div>
        </Transition>
      </div>
    </FullScreenStep>

    <BottomActionBar inline :label="ctaLabel" :disabled="ctaDisabled" @click="onCta" />
  </div>
</template>

<style scoped>
/* Slide-up entry; slide-down exit while `is-closing` holds. Same idiom
   as the SewPostCreateFlow / RentalBookingFlow so the family is coherent. */
.scan-modal {
  animation: scan-modal-slide-up 300ms cubic-bezier(0.32, 0.72, 0, 1);
  will-change: transform, opacity;
}
.scan-modal.is-closing {
  animation: scan-modal-slide-down 260ms cubic-bezier(0.4, 0, 1, 1) forwards;
  pointer-events: none;
}
@keyframes scan-modal-slide-up {
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
@keyframes scan-modal-slide-down {
  from { transform: translateY(0); opacity: 1; }
  to { transform: translateY(100%); opacity: 0; }
}

/* ── Scan canvas — the image that hosts the scan + shrinks when done.
   The default state lets the image breathe (max-h 60vh). After a
   successful scan the canvas pushes up and shrinks (max-h 220px) so
   the result list dropping in below has room. Bound via the
   `.is-complete` class set by Vue when `estimate` is truthy. */
.scan-canvas {
  transition: transform 520ms cubic-bezier(0.22, 0.61, 0.36, 1);
}
.scan-canvas-img {
  max-height: 60vh;
  transition: max-height 520ms cubic-bezier(0.22, 0.61, 0.36, 1);
}
.scan-canvas.is-complete .scan-canvas-img {
  max-height: 220px;
}
.scan-canvas.is-complete {
  transform: translateY(-2px);
  box-shadow: 0 1px 0 rgba(15, 14, 12, 0.04);
}

/* Final-state pulse for the progress bar — once full + green, do a
   soft glow tap so the completion reads as celebratory rather than
   flat. */
.scan-progress-complete {
  animation: scan-progress-pulse 900ms ease-out;
}
@keyframes scan-progress-pulse {
  0%   { box-shadow: 0 0 0 0 rgba(29, 158, 117, 0.55); }
  60%  { box-shadow: 0 0 0 8px rgba(29, 158, 117, 0); }
  100% { box-shadow: 0 0 0 0 rgba(29, 158, 117, 0); }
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

/* ── Scan overlay — Gemini-style "AI is looking at this" affordance.
   Four layers stacked: a faint grid, a soft vertical glow, a bright
   sweeping line, and HUD corner reticles. The whole overlay sits
   above the photo and pointer-events-none. Once segmentation lands
   the line + glow get clipped to the person mask via CSS mask-image
   so the scan visibly hugs the silhouette. Colour is high-saturation
   cyan (#00E5FF family) so the highlight reads on any photo. */
.scan-overlay {
  background: linear-gradient(180deg, rgba(0, 229, 255, 0.1), rgba(0, 229, 255, 0));
  mix-blend-mode: screen;
}

/* While a mask is available, clip the inner layers to the person
   silhouette via `mask-image`. The `--scan-mask` var is set inline by
   Vue when the provider emits the segment-done event. Once the mask
   is applied, the clip layer also gets a bright "lock-on" flash —
   a brief brightness bump + scale tick — so the chromakey arrival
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
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(220, 255, 255, 1) 50%,
    transparent 100%
  );
  box-shadow:
    0 0 28px rgba(0, 229, 255, 1),
    0 0 56px rgba(0, 229, 255, 0.9);
}
@keyframes scan-lockon {
  0%   { filter: brightness(1.8) saturate(1.6); transform: scale(1.02); }
  100% { filter: brightness(1) saturate(1); transform: scale(1); }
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

/* Persistent subject highlight — EDGE ONLY. The SVG filter inside the
   element extracts the ~3px band just outside the silhouette and
   colours it cyan. This CSS layer adds an outer halo (drop-shadows on
   the SVG itself, which respect the visible cyan edge as their
   source) and a subtle pulse on opacity to keep the "lock-on" reading
   alive without being noisy. */
.scan-highlight {
  filter:
    drop-shadow(0 0 4px rgba(0, 229, 255, 0.85))
    drop-shadow(0 0 12px rgba(0, 229, 255, 0.4));
  animation: scan-highlight-pulse 2.4s ease-in-out infinite;
}
@keyframes scan-highlight-pulse {
  0%, 100% { opacity: 0.85; }
  50%      { opacity: 1; }
}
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
  mix-blend-mode: screen;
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
  mix-blend-mode: screen;
  animation: scan-glow-sweep 2.4s ease-in-out infinite;
}

.scan-line {
  position: absolute;
  left: 0;
  right: 0;
  height: 2.5px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(220, 250, 255, 1) 50%,
    transparent 100%
  );
  box-shadow:
    0 0 22px rgba(0, 229, 255, 1),
    0 0 44px rgba(0, 229, 255, 0.8);
  animation: scan-line-sweep 2.4s ease-in-out infinite;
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
.scan-corner--tl { top: 12px; left: 12px; border-top-width: 2px; border-left-width: 2px; }
.scan-corner--tr { top: 12px; right: 12px; border-top-width: 2px; border-right-width: 2px; }
.scan-corner--bl { bottom: 12px; left: 12px; border-bottom-width: 2px; border-left-width: 2px; }
.scan-corner--br { bottom: 12px; right: 12px; border-bottom-width: 2px; border-right-width: 2px; }

@keyframes scan-line-sweep {
  0%   { top: 0%; }
  50%  { top: calc(100% - 2px); }
  100% { top: 0%; }
}
@keyframes scan-glow-sweep {
  0%   { background-position: 0% 0%; }
  50%  { background-position: 0% 100%; }
  100% { background-position: 0% 0%; }
}
@keyframes scan-grid-fade {
  0%, 100% { opacity: 0.25; }
  50% { opacity: 0.55; }
}
@keyframes scan-corner-pulse {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}
</style>

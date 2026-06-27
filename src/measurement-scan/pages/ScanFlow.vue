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
import { computed, onActivated, onBeforeUnmount, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import FullScreenStep from '@/components/layout/FullScreenStep.vue';
import IconX from '@/components/icons/IconX.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import { useMeasurementsStore } from '@/stores/measurements';
import { useUiStore } from '@/stores/ui';
import { ZONES, formatLength } from '@/data/measurement-zones';
import type { MeasurementZone } from '@/types/domain';
import { getProvider, type MeasurementEstimate } from '../provider';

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
const step = ref<1 | 2 | 3>(1);
const TOTAL_STEPS = 3;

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

// ─── Step 3: review ─────────────────────────────────────────────────
const estimating = ref(false);
const estimate = ref<MeasurementEstimate | null>(null);
const estimateError = ref<string | null>(null);

const zoneList = computed(() => {
  if (!estimate.value) return [] as { zone: MeasurementZone; label: string; cm: number; confidence: 'high' | 'low' }[];
  return ZONES.filter((z) => estimate.value!.measurements[z.zone] != null).map((z) => ({
    zone: z.zone,
    label: z.label,
    cm: estimate.value!.measurements[z.zone] as number,
    confidence: estimate.value!.confidence[z.zone] ?? 'low',
  }));
});

async function runEstimate() {
  if (!imageFile.value || heightCm.value == null) return;
  estimating.value = true;
  estimateError.value = null;
  estimate.value = null;
  try {
    const provider = getProvider();
    const result = await provider.estimateMeasurements(imageFile.value, heightCm.value);
    if (!Object.keys(result.measurements).length) {
      estimateError.value = "We couldn't pick out a full body in that photo. Try again with a plainer background.";
      return;
    }
    estimate.value = result;
    step.value = 3;
  } catch {
    estimateError.value =
      'Estimation failed. Check the photo or skip back to manual entry.';
  } finally {
    estimating.value = false;
  }
}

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
  else if (step.value === 2 && imageFile.value) void runEstimate();
}

function back() {
  if (step.value === 1) close();
  else if (step.value === 2) step.value = 1;
  else if (step.value === 3) step.value = 2;
}

const ctaLabel = computed(() => {
  if (step.value === 1) return 'Continue';
  if (step.value === 2) return estimating.value ? 'Estimating…' : 'Estimate from photo';
  return saving.value ? 'Saving…' : `Use these ${zoneList.value.length} values`;
});

const ctaDisabled = computed(() => {
  if (step.value === 1) return !heightValid.value;
  if (step.value === 2) return !imageFile.value || estimating.value;
  return saving.value || !estimate.value;
});

function onCta() {
  if (step.value === 3) void applyAndExit();
  else next();
}

// Cleanup: photo + object URL never persist beyond the flow.
onBeforeUnmount(() => {
  clearImage();
  estimate.value = null;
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
        <h1 v-else-if="step === 2" class="font-display text-2xl text-ink-1 mb-3.5">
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
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            capture="user"
            class="hidden"
            @change="onFile"
          />
        </div>

        <div v-else class="relative">
          <img
            :src="imageUrl"
            alt="Your scan photo"
            class="w-full aspect-[3/4] object-cover rounded-card bg-warm"
          />
          <button
            type="button"
            class="absolute top-3 right-3 w-8 h-8 rounded-full bg-ink-1/80 text-white grid place-items-center"
            aria-label="Remove photo"
            @click="clearImage"
          >
            <IconX :size="14" />
          </button>
        </div>

        <div class="bg-warm/40 rounded-btn px-4 py-3 grid gap-1.5 text-[12px] text-ink-2 leading-relaxed">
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
      </div>

      <!-- ─── Step 3: review ─── -->
      <div v-else-if="step === 3" class="grid gap-3">
        <p class="text-[13px] text-ink-2 leading-relaxed">
          Tap "Use these values" to drop them into the measurement profile. Every
          value lands editable with a "verify" badge so you can correct it before
          tailors ever see it.
        </p>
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
          Low-confidence values are flagged with a verify badge. They're rough — a
          tape measure beats a photo for these.
        </p>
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
</style>

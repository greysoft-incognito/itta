<script setup lang="ts">
import { computed, onActivated, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useForm, useRequest } from '@/services/alova';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import FullScreenStep from '@/components/layout/FullScreenStep.vue';
import IconX from '@/components/icons/IconX.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import TargetGenderPicker from '@/components/ui/TargetGenderPicker.vue';
import { sewPostsApi, type CreateSewPostInput } from '@/services/api/sew-posts';
import { fashionIdApi, type ResolvedStyle } from '@/services/api/fashion-id';
import { isFashionId } from '@/utils/fashion-id';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { encodeDemoTag } from '@/utils/demo-visuals';
import { formatNaira } from '@/utils/format';
import { defaultTargetGender } from '@/utils/content-pref';
import type { FashionId, TargetGender } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const step = ref(1);
const total = 5;

// Form state
const body = ref('');
const tagInput = ref('');
const tags = ref<string[]>([]);
const budgetKind = ref<'fixed' | 'open'>('fixed');
const budgetAmount = ref<string>('40000');
const deliveryDays = ref<string>('14');
const location = ref('');

// Bid gates (step 4), all off by default → anyone bids.
const gateMinRating = ref<number | null>(null);
const gateMinReliability = ref<number | null>(null);
const gateMinJobs = ref<number | null>(null);
const gateProOnly = ref(false);
const gateSpecialism = ref(false);

const bidGates = computed(() => {
  const g: Record<string, number | boolean> = {};
  if (gateMinRating.value != null) g.minRating = gateMinRating.value;
  if (gateMinReliability.value != null) g.minReliability = gateMinReliability.value;
  if (gateMinJobs.value != null) g.minCompletedJobs = gateMinJobs.value;
  if (gateProOnly.value) g.proOnly = true;
  if (gateSpecialism.value) g.specialismMatchRequired = true;
  return Object.keys(g).length ? g : undefined;
});

// Visuals: uploaded photos + tagged public styles (by Fashion ID)
const images = ref<string[]>([]);
const imageRefs = ref<{ id?: string; url: string }[]>([]);
const targetGender = ref<TargetGender>(defaultTargetGender(auth.user?.gender));
const styleIdInput = ref('');
const styleIdError = ref<string | null>(null);
const taggedStyles = ref<ResolvedStyle[]>([]);

// Demo placeholder workaround — the backend upload pipeline is broken
// right now, so the user can opt to attach N stub-SVG visuals so the
// post has *something* visual. Either real uploads, tagged styles, or
// this demo flag must be present before submit is enabled. Max 10
// total visuals per post.
const MAX_VISUALS = 10;
// Minimum 3 visuals per post. A sew request is a brief for tailors to
// bid on; one image isn't enough context to give a confident quote.
// Three forces at least a main reference + a detail + a context shot.
// Visuals can be any mix of uploads, tagged styles, and demo
// placeholders (the existing tagged-style + demo paths still count).
const MIN_VISUALS = 3;
const useDemoFallback = ref(false);
const demoCount = ref(3);

const totalVisuals = computed(
  () => images.value.length + taggedStyles.value.length + (useDemoFallback.value ? demoCount.value : 0),
);
const hasVisuals = computed(() => totalVisuals.value >= MIN_VISUALS);
const visualsRemaining = computed(() => Math.max(0, MIN_VISUALS - totalVisuals.value));
const demoCountOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Resolve a pasted Fashion ID against the API on demand. `resolveStyle` returns
// `ResolvedStyle | null` (null when the id isn't a design/fabric) and throws
// RequestException(404) when the id is unknown — both surface the same
// "couldn't find that style" message below.
const { send: resolveStyleSend } = useRequest((fid: string) => fashionIdApi.resolveStyle(fid), {
  immediate: false,
});

async function attachStyle() {
  const raw = styleIdInput.value.trim().toUpperCase();
  if (!raw) return;
  if (!isFashionId(raw)) {
    styleIdError.value = 'Use the full ID, e.g. ITT-D-4829';
    return;
  }
  if (taggedStyles.value.some((s) => s.fashionId === raw)) {
    styleIdError.value = 'Already tagged.';
    return;
  }
  if (taggedStyles.value.length >= 3) {
    styleIdError.value = 'You can tag up to 3 styles.';
    return;
  }
  let resolved: ResolvedStyle | null = null;
  try {
    resolved = await resolveStyleSend(raw);
  } catch {
    // RequestException (e.g. 404 unknown id) → same "not found" UX as a null miss.
    resolved = null;
  }
  if (!resolved) {
    styleIdError.value = "We couldn't find that style. Check the ID and try again.";
    return;
  }
  // Guard again — the input may have filled to 3 (or duplicated) while awaiting.
  if (taggedStyles.value.length >= 3) {
    styleIdError.value = 'You can tag up to 3 styles.';
    return;
  }
  if (taggedStyles.value.some((s) => s.fashionId === resolved!.fashionId)) {
    styleIdError.value = 'Already tagged.';
    return;
  }
  taggedStyles.value.push(resolved);
  styleIdInput.value = '';
  styleIdError.value = null;
}
function removeStyle(fid: FashionId) {
  taggedStyles.value = taggedStyles.value.filter((s) => s.fashionId !== fid);
}

const popularTags = [
  'Agbada',
  'Senator',
  'Gown',
  'Kaftan',
  'Bridal',
  'Aso-Oke',
  'Aso-ebi',
  'Wedding',
  'Quick',
  'Lace',
  'Isiagu',
];

function addTag(t: string) {
  const clean = t.trim();
  if (!clean) return;
  if (tags.value.includes(clean)) return;
  if (tags.value.length >= 6) return;
  tags.value.push(clean);
  tagInput.value = '';
}
function removeTag(t: string) {
  tags.value = tags.value.filter((x) => x !== t);
}
function onTagKey(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    addTag(tagInput.value);
  }
}

function canAdvance(): boolean {
  if (step.value === 1) return body.value.trim().length >= 20;
  if (step.value === 2) {
    if (budgetKind.value === 'fixed' && !(Number(budgetAmount.value) > 0)) return false;
    if (!(Number(deliveryDays.value) > 0)) return false;
    return true;
  }
  if (step.value === 3) {
    // Every post must carry at least MIN_VISUALS visuals across uploads,
    // tagged styles, and the demo-placeholder opt-in.
    return hasVisuals.value;
  }
  return true;
}

function next() {
  if (!canAdvance()) return;
  if (step.value < total) {
    step.value++;
    window.scrollTo({ top: 0 });
  }
}
function back() {
  if (step.value > 1) {
    step.value--;
    window.scrollTo({ top: 0 });
  } else {
    router.back();
  }
}

// Modal entry / exit animation state. The wrapper's `:key` rotates per
// activation so the slide-up keyframe fires fresh each time the page is
// shown (initial mount + every KeepAlive re-show). `closing` flips on
// when X is tapped: the modal animates DOWN, and only when the slide-
// down finishes do we actually pop the route. Without this, the modal
// would snap out instantly because router.back() unmounts immediately.
const CLOSE_MS = 260;
const enterKey = ref(0);
const closing = ref(false);
onActivated(() => {
  enterKey.value++;
  closing.value = false;
});

// Hard dismiss — used by the X close at top-left. Plays the slide-down
// exit animation, then pops the route once the animation has finished.
// Falls back to /client/posts when there's no in-app history (deep
// link / refresh).
function close() {
  if (closing.value) return;
  closing.value = true;
  window.setTimeout(() => {
    const hasHistory = window.history.length > 1 && window.history.state?.back != null;
    if (hasHistory) {
      router.back();
    } else {
      void router.replace('/client/posts');
    }
  }, CLOSE_MS);
}

// The wizard's answers live in per-step local refs, so adopting `useForm`'s
// own `form` wholesale would be awkward. Instead the hook binds the create
// Method and we hand it the assembled payload at submit time via `send()`.
const {
  send: sendCreate,
  loading: submitting,
  onSuccess,
  onError,
} = useForm(
  // useForm's handler is `(form, ...sendArgs)`; this wizard keeps its answers
  // in per-step refs rather than `form`, so we ignore `form` and use the
  // payload assembled in `submit()` and handed to `send()`.
  (_form: Record<string, never>, payload: CreateSewPostInput) => sewPostsApi.create(payload),
  { immediate: false },
);

onSuccess(async ({ data: post }) => {
  ui.toast('Sew request is live, tailors can now bid.', 'success');
  await router.replace(`/client/posts/${post.id}`);
});

// `create` throws ValidationException (422) / RequestException on failure;
// surface it as a toast (the hook's `error` ref is also available if an
// inline surface is ever added).
onError(({ error: err }) => {
  ui.toast(err?.message || 'Could not post. Please try again.', 'error');
});

async function submit() {
  if (submitting.value || !canAdvance()) return;
  // Demo-visual placeholders ride along on the post's tags as `__demo:N`,
  // stripped on render. Round-trips through the backend so every device
  // sees the same placeholder count.
  const outboundTags = useDemoFallback.value
    ? [...tags.value, encodeDemoTag(demoCount.value)]
    : tags.value;
  const payload: CreateSewPostInput = {
    body: body.value.trim(),
    tags: outboundTags,
    budget:
      budgetKind.value === 'open'
        ? { kind: 'open' }
        : { kind: 'fixed', amount: Number(budgetAmount.value) },
    desiredDeliveryDays: Number(deliveryDays.value) || undefined,
    location: location.value || undefined,
    clientId: auth.user?.id ?? 'client-me',
    clientName: auth.user?.name ?? 'You',
    images: imageRefs.value.length
      ? imageRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id))
      : undefined,
    taggedStyleIds: taggedStyles.value.length
      ? taggedStyles.value.map((s) => s.fashionId)
      : undefined,
    bidGates: bidGates.value,
    targetGender: targetGender.value,
  };
  await sendCreate(payload);
}

const budgetLabel = computed(() =>
  budgetKind.value === 'open'
    ? 'Open, tailors propose'
    : formatNaira(Number(budgetAmount.value) || 0),
);
</script>

<template>
  <!-- Slide-up modal wrapper. The `:key` rotates on every KeepAlive
       activation so the entry animation fires each time the user
       opens the composer, not just the first time. animation-fill-mode
       stays at its default `none` so the transform is removed after
       the slide settles — sticky positioning on the inner header then
       resolves against the real viewport, not a transformed parent. -->
  <div :key="`create-modal-${enterKey}`" :class="['create-modal', closing && 'is-closing']">
    <!-- Modal header. X close on the left always dismisses the whole
         flow; chevron-left on the right walks back one step (visible
         only past step 1, since on step 1 the X already exits). -->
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
      <h1 class="text-base font-bold text-ink-1">New sew request</h1>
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

  <FullScreenStep :current="step" :total="total" :label="`STEP ${step} OF ${total}`">
    <template #title>
      <h1 v-if="step === 1" class="font-display text-2xl text-ink-1 mb-3.5">
        What do you want sewn?
      </h1>
      <h1 v-else-if="step === 2" class="font-display text-2xl text-ink-1 mb-3.5">
        Budget &amp; timeline
      </h1>
      <h1 v-else-if="step === 3" class="font-display text-2xl text-ink-1 mb-3.5">Add visuals</h1>
      <h1 v-else-if="step === 4" class="font-display text-2xl text-ink-1 mb-3.5">Who can bid?</h1>
      <h1 v-else class="font-display text-2xl text-ink-1 mb-3.5">Review &amp; post</h1>
    </template>

    <!-- Step 1 -->
    <div v-if="step === 1" class="grid gap-4">
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">
          Describe it (at least 20 characters)
        </span>
        <textarea
          v-model="body"
          rows="5"
          placeholder="e.g. Modern agbada with embroidery for a wedding in 3 weeks. I have aso-oke fabric ready."
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
        />
        <span class="text-[11px] text-ink-3 mt-1 block">{{ body.length }} chars</span>
      </label>
      <div>
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Tags ({{ tags.length }}/6)</span>
        <div
          class="bg-white border-[1.5px] border-line rounded-btn px-3 py-2 flex flex-wrap gap-1.5 focus-within:border-gold transition-colors"
        >
          <span
            v-for="t in tags"
            :key="t"
            class="text-[11px] font-semibold bg-navy-1 text-white px-2.5 py-1 rounded-md flex items-center gap-1"
          >
            {{ t }}
            <button type="button" class="opacity-70 hover:opacity-100" @click="removeTag(t)">
              ×
            </button>
          </span>
          <input
            v-model="tagInput"
            type="text"
            :placeholder="tags.length ? 'Add tag…' : 'Type and press Enter'"
            class="flex-1 min-w-[100px] py-1.5 text-sm bg-transparent focus:outline-none"
            @keydown="onTagKey"
          />
        </div>
        <div class="flex flex-wrap gap-1.5 mt-2.5">
          <button
            v-for="t in popularTags"
            :key="t"
            type="button"
            :disabled="tags.includes(t) || tags.length >= 6"
            class="text-[11px] font-semibold border border-line bg-white px-2.5 py-1 rounded-md hover:border-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            @click="addTag(t)"
          >
            + {{ t }}
          </button>
        </div>
      </div>

      <TargetGenderPicker v-model="targetGender" label="Who is this for?" />
    </div>

    <!-- Step 2 -->
    <div v-if="step === 2" class="grid gap-4">
      <div>
        <div class="text-xs font-bold text-ink-2 mb-2">Budget</div>
        <div class="flex gap-2.5 mb-3">
          <button
            type="button"
            :class="[
              'flex-1 py-3 rounded-btn text-sm font-bold border-[1.5px] transition-colors',
              budgetKind === 'fixed'
                ? 'bg-navy-1 text-white border-navy-1'
                : 'bg-white text-ink-2 border-line',
            ]"
            @click="budgetKind = 'fixed'"
          >
            Set a budget
          </button>
          <button
            type="button"
            :class="[
              'flex-1 py-3 rounded-btn text-sm font-bold border-[1.5px] transition-colors',
              budgetKind === 'open'
                ? 'bg-navy-1 text-white border-navy-1'
                : 'bg-white text-ink-2 border-line',
            ]"
            @click="budgetKind = 'open'"
          >
            Open / quote me
          </button>
        </div>
        <AppInput
          v-if="budgetKind === 'fixed'"
          v-model="budgetAmount"
          type="text"
          inputmode="numeric"
          label="Amount (NGN)"
          placeholder="40000"
        />
      </div>
      <AppInput
        v-model="deliveryDays"
        type="text"
        inputmode="numeric"
        label="Delivery in (days)"
        placeholder="14"
      />
      <AppInput v-model="location" label="Location (optional)" placeholder="e.g. Lagos, Abuja" />
    </div>

    <!-- Step 3, visuals (uploads + tag-by-fashion-id + demo fallback). -->
    <div v-if="step === 3" class="grid gap-5">
      <p class="text-[12px] text-ink-3 leading-snug">
        Every sew request needs at least <strong class="text-ink-1">{{ MIN_VISUALS }} visuals</strong>
        so tailors can quote with confidence. Upload photos, tag a public style by
        <strong class="text-ink-1">Fashion ID</strong>, or use demo placeholders while uploads are
        being fixed. Max {{ MAX_VISUALS }} total.
      </p>
      <div
        v-if="visualsRemaining > 0"
        class="bg-warm/60 border border-line rounded-btn px-3 py-2 text-[11px] font-bold text-ink-2"
      >
        Add {{ visualsRemaining }} more — currently {{ totalVisuals }} / {{ MIN_VISUALS }}.
      </div>

      <!-- Photo uploader -->
      <PhotoUploader
        v-model="images"
        :max="MAX_VISUALS"
        kind="sew-post"
        label="Upload photos"
        hint="Up to 10 portrait photos. Tap an image to remove."
        @update:refs="(refs) => (imageRefs = refs)"
      />

      <!-- Tag a style by Fashion ID -->
      <div>
        <span class="block text-xs font-bold text-ink-2 mb-1.5">
          Tag a style by Fashion ID ({{ taggedStyles.length }}/3)
        </span>
        <div class="flex gap-2">
          <input
            v-model="styleIdInput"
            type="text"
            placeholder="ITT-D-4829"
            class="flex-1 bg-white border-[1.5px] border-line rounded-btn px-3.5 py-2.5 text-sm font-bold tracking-wide uppercase placeholder:text-ink-3 placeholder:normal-case placeholder:font-normal placeholder:tracking-normal focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
            @keydown.enter.prevent="attachStyle"
          />
          <button
            type="button"
            class="px-4 py-2.5 rounded-btn text-sm font-bold bg-navy-1 text-white hover:bg-navy-2 transition-colors disabled:opacity-40"
            :disabled="!styleIdInput || taggedStyles.length >= 3"
            @click="attachStyle"
          >
            Attach
          </button>
        </div>
        <p v-if="styleIdError" class="text-[11px] text-coral font-semibold mt-1">
          {{ styleIdError }}
        </p>
        <p v-else class="text-[11px] text-ink-3 mt-1">
          Find Fashion IDs on any public design or fabric card.
        </p>

        <!-- Resolved style chips -->
        <div v-if="taggedStyles.length" class="grid grid-cols-3 gap-2 mt-3">
          <div
            v-for="s in taggedStyles"
            :key="s.fashionId"
            class="relative aspect-square rounded-[12px] overflow-hidden bg-warm border border-line"
          >
            <img
              v-if="s.imageUrl"
              :src="s.imageUrl"
              :alt="s.label"
              class="absolute inset-0 w-full h-full object-cover"
            />
            <div
              class="absolute inset-0 mix-blend-multiply opacity-45"
              :style="{ background: s.swatch }"
            />
            <button
              type="button"
              class="absolute top-1 right-1 w-6 h-6 rounded-full bg-navy-1/80 text-white grid place-items-center text-xs hover:bg-coral transition-colors"
              aria-label="Remove"
              @click="removeStyle(s.fashionId)"
            >
              ×
            </button>
            <div
              class="absolute inset-x-0 bottom-0 px-1.5 py-1 text-white bg-gradient-to-b from-transparent to-navy-1/85"
            >
              <div class="text-[8px] font-bold uppercase tracking-wider text-gold">
                {{ s.kind }}
              </div>
              <div class="text-[10px] font-bold truncate">{{ s.label }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Demo placeholder opt-in. Local-only stub: the count selected
           here is recorded against the new post id on success so the
           post renders N SVG placeholders wherever it's surfaced. -->
      <div class="bg-warm/40 border border-line rounded-card p-4">
        <label class="flex items-start gap-3 cursor-pointer">
          <input
            v-model="useDemoFallback"
            type="checkbox"
            class="accent-gold w-4 h-4 mt-0.5 shrink-0"
          />
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-ink-1">Use demo visuals</div>
            <p class="text-[11px] text-ink-3 mt-0.5 leading-snug">
              Attach SVG placeholders to your post while real uploads are being fixed. Useful for
              testing the flow when you don't have photos handy.
            </p>
          </div>
        </label>

        <div v-if="useDemoFallback" class="mt-3 pt-3 border-t border-line/60">
          <div class="text-[11px] font-bold text-ink-2 mb-2">
            How many placeholders? <span class="text-ink-3 font-medium">({{ demoCount }})</span>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="n in demoCountOptions"
              :key="`dc-${n}`"
              type="button"
              :class="[
                'w-9 h-9 rounded-lg text-xs font-bold border transition-colors',
                demoCount === n
                  ? 'bg-navy-1 text-white border-navy-1'
                  : 'bg-white text-ink-2 border-line hover:border-gold',
              ]"
              @click="demoCount = n"
            >
              {{ n }}
            </button>
          </div>
        </div>
      </div>

      <!-- Inline validation hint. -->
      <p
        v-if="!hasVisuals"
        class="text-[12px] text-coral font-semibold leading-snug -mt-1"
      >
        Add at least {{ MIN_VISUALS }} visuals: any mix of uploads, tagged styles, or the demo
        placeholders above.
      </p>
    </div>

    <!-- Step 4, Who can bid? -->
    <div v-if="step === 4" class="grid gap-4">
      <p class="text-[12px] text-ink-3 leading-snug">
        Set who can bid. Leave everything off and anyone can. Clients usually start loose and add a
        gate or two only if they keep getting bad bids.
      </p>

      <!-- Min rating -->
      <div class="bg-white border-[1.5px] border-line rounded-card p-4">
        <div class="flex items-baseline justify-between mb-1">
          <span class="text-sm font-bold text-ink-1">Min star rating</span>
          <span class="text-[10px] text-ink-3">
            <template v-if="gateMinRating != null">{{ gateMinRating.toFixed(1) }}★+</template>
            <template v-else>Off</template>
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="5"
          step="0.5"
          :value="gateMinRating ?? 0"
          class="w-full accent-gold"
          @input="gateMinRating = Number(($event.target as HTMLInputElement).value) || null"
        />
      </div>

      <!-- Min reliability -->
      <div class="bg-white border-[1.5px] border-line rounded-card p-4">
        <div class="flex items-baseline justify-between mb-1">
          <span class="text-sm font-bold text-ink-1">Min reliability</span>
          <span class="text-[10px] text-ink-3">
            <template v-if="gateMinReliability != null">{{ gateMinReliability }}/100</template>
            <template v-else>Off</template>
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          :value="gateMinReliability ?? 0"
          class="w-full accent-gold"
          @input="gateMinReliability = Number(($event.target as HTMLInputElement).value) || null"
        />
      </div>

      <!-- Min completed jobs -->
      <AppInput
        :model-value="gateMinJobs?.toString() ?? ''"
        type="text"
        inputmode="numeric"
        label="Min completed jobs (optional)"
        placeholder="e.g. 10"
        @update:model-value="(v) => (gateMinJobs = v ? Number(v) : null)"
      />

      <!-- Toggles -->
      <label
        class="flex items-center gap-3 bg-white border-[1.5px] border-line rounded-card px-4 py-3 cursor-pointer"
      >
        <input v-model="gateProOnly" type="checkbox" class="accent-gold w-4 h-4" />
        <div class="flex-1">
          <div class="text-sm font-bold text-ink-1">Itta Pro only</div>
          <div class="text-[11px] text-ink-3">Only verified subscribers can bid.</div>
        </div>
      </label>

      <label
        class="flex items-center gap-3 bg-white border-[1.5px] border-line rounded-card px-4 py-3 cursor-pointer"
      >
        <input v-model="gateSpecialism" type="checkbox" class="accent-gold w-4 h-4" />
        <div class="flex-1">
          <div class="text-sm font-bold text-ink-1">Specialism match required</div>
          <div class="text-[11px] text-ink-3">
            Tailor must list at least one of your tags ({{ tags.join(', ') || 'none yet' }}) as a
            specialism.
          </div>
        </div>
      </label>
    </div>

    <!-- Step 5 review -->
    <div v-if="step === 5" class="grid gap-3">
      <div class="itta-card p-4">
        <div class="text-[10px] font-bold text-gold tracking-wider mb-2">DESCRIPTION</div>
        <div class="text-sm text-ink-1 leading-relaxed">{{ body || ', ' }}</div>
      </div>
      <div class="itta-card p-4">
        <div class="text-[10px] font-bold text-gold tracking-wider mb-2">TAGS</div>
        <div v-if="tags.length" class="flex flex-wrap gap-1.5">
          <span
            v-for="t in tags"
            :key="t"
            class="text-[11px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
            >{{ t }}</span
          >
        </div>
        <div v-else class="text-sm text-ink-3">No tags</div>
      </div>
      <div class="itta-card p-4">
        <div class="text-[10px] font-bold text-gold tracking-wider mb-2">BUDGET &amp; TIMELINE</div>
        <div class="text-sm text-ink-1">
          {{ budgetLabel }}<span v-if="deliveryDays"> · in {{ deliveryDays }} days</span>
        </div>
        <div v-if="location" class="text-[11px] text-ink-3 mt-1">{{ location }}</div>
      </div>
      <div v-if="images.length || taggedStyles.length" class="itta-card p-4">
        <div class="text-[10px] font-bold text-gold tracking-wider mb-2">VISUALS</div>
        <div class="grid grid-cols-4 gap-1.5">
          <div
            v-for="(src, i) in images"
            :key="`img-${i}`"
            class="relative aspect-square rounded-[10px] overflow-hidden bg-warm"
          >
            <img :src="src" alt="" class="absolute inset-0 w-full h-full object-cover" />
          </div>
          <div
            v-for="s in taggedStyles"
            :key="`tag-${s.fashionId}`"
            class="relative aspect-square rounded-[10px] overflow-hidden bg-warm"
          >
            <img
              v-if="s.imageUrl"
              :src="s.imageUrl"
              alt=""
              class="absolute inset-0 w-full h-full object-cover"
            />
            <div
              class="absolute inset-0 mix-blend-multiply opacity-50"
              :style="{ background: s.swatch }"
            />
            <span
              class="absolute top-1 left-1 text-[7px] font-bold tracking-wider bg-navy-1/80 text-white px-1 py-0.5 rounded uppercase"
            >
              {{ s.kind }}
            </span>
          </div>
        </div>
      </div>
      <div class="text-[11px] text-ink-3 px-1">
        Anyone on Itta will see this. Tailors will bid and you'll pick.
      </div>
    </div>
  </FullScreenStep>

    <BottomActionBar
      v-if="step < total"
      inline
      label="Continue"
      variant="primary"
      :disabled="!canAdvance()"
      @click="next"
    />
    <BottomActionBar
      v-else
      inline
      label="Post publicly"
      variant="gold"
      :loading="submitting"
      @click="submit"
    />
  </div>
</template>

<style scoped>
/* Slide-up entry. Plays on every activation (the wrapper's `:key`
   rotates per-activation, forcing a fresh node and a fresh animation).
   `animation-fill-mode: none` (default) so the transform is removed
   after the keyframe finishes — sticky positioning on the inner header
   then resolves against the real viewport rather than a transformed
   parent. iOS-style decelerate curve. */
.create-modal {
  animation: create-modal-slide-up 300ms cubic-bezier(0.32, 0.72, 0, 1);
  will-change: transform, opacity;
}

/* Slide-down exit. Overrides the entry animation while `is-closing`
   is set. `forwards` holds the final state (modal off-screen) until
   router.back() unmounts the page — without this, the modal would
   snap back to translateY(0) at the moment the animation ends. */
.create-modal.is-closing {
  animation: create-modal-slide-down 260ms cubic-bezier(0.4, 0, 1, 1) forwards;
  pointer-events: none;
}

@keyframes create-modal-slide-up {
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
@keyframes create-modal-slide-down {
  from {
    transform: translateY(0);
    opacity: 1;
  }
  to {
    transform: translateY(100%);
    opacity: 0;
  }
}
</style>

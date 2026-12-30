<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import FullScreenStep from '@/components/layout/FullScreenStep.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import TailorDesignPicker from '@/components/domain/TailorDesignPicker.vue';
import { designsApi } from '@/services/api/designs';
import { tailorsApi } from '@/services/api/tailors';
import {
  directSewRequestsApi,
  type CreateDirectSewRequestInput,
} from '@/services/api/direct-sew-requests';
import { useMeasurementsStore } from '@/stores/measurements';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { isTierMet } from '@/services/api/kyc';
import { useFashionIdLookup } from '@/composables/useFashionIdLookup';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import AddressSelectSheet from '@/components/commerce/AddressSelectSheet.vue';
import FabricPickerSheet from '@/components/commerce/FabricPickerSheet.vue';
import FabricSummary from '@/components/commerce/FabricSummary.vue';
import { addressesApi } from '@/services/api/addresses';
import { completionPercent } from '@/utils/measurements';
import { ZONES } from '@/data/measurement-zones';
import { formatNaira } from '@/utils/format';
import { toastUserError } from '@/utils/user-error';
import CountrySelect from '@/components/ui/CountrySelect.vue';
import { DEFAULT_COUNTRY } from '@/utils/countries';
import { diasporaNoteLine } from '@/utils/diaspora';
import { styleEventsApi } from '@/services/api/style-events';
import { countdownParts, styleDayNoteLine } from '@/utils/style-event';
import type { StyleEvent, StyleEventStyle } from '@/types/style-event';
import type { FashionId } from '@/types/domain';
import type {
  Design,
  Tailor,
  DesignReferenceKind,
  DesignReference,
  FabricHandling,
  RequestFabric,
  BudgetSpec,
} from '@/types/domain';

const route = useRoute();
const router = useRouter();
const measurements = useMeasurementsStore();
const auth = useAuthStore();
const ui = useUiStore();

const HIGH_VALUE_THRESHOLD = 50_000;
const showKycGate = ref(false);

const step = ref(1);
const total = 4;

// Loaded tailor context
const tailor = ref<Tailor | null>(null);

// A design can be pre-selected (from a design page's "Request this design"); the
// flow then skips the "what should we sew" step.
const preselectedDesignId = ref<string | null>((route.query.design as string) || null);
// The design to sew, picked in step 1 or loaded from the pre-selected id.
const selectedDesign = ref<Design | null>(null);

const shipCountry = ref(DEFAULT_COUNTRY);
const international = computed(() => shipCountry.value !== DEFAULT_COUNTRY);

// Local orders: where the finished piece is delivered. Optional, but with it the
// order the tailor creates comes with a delivery fee quoted to this address.
const showAddressSheet = ref(false);
const deliveryAddressId = ref<string | null>(null);
const { data: addresses, send: loadAddresses } = useRequest(() => addressesApi.list(), {
  immediate: false,
  initialData: [],
});
const deliveryAddress = computed(
  () => addresses.value.find((a) => a.id === deliveryAddressId.value) ?? null,
);

async function loadDeliveryAddresses(): Promise<void> {
  try {
    await loadAddresses();
  } catch (error) {
    // Not fatal: the request can still go without an address.
    console.error('[itta:sew-request:addresses]', error);
    return;
  }
  if (!deliveryAddressId.value) {
    deliveryAddressId.value = addresses.value.find((a) => a.isDefault)?.id ?? null;
  }
}

async function pickDeliveryAddress(id: string): Promise<void> {
  deliveryAddressId.value = id;
  // The sheet may have just added this address, so refresh the list to show it.
  await loadDeliveryAddresses();
}

void loadDeliveryAddresses();

// Style Day order: the client came from an event style page, having picked
// one of the tailors who joined. The style and its event price are fixed, so
// step 1 is skipped and the budget is locked. The server sets the price
// from the style itself, whatever amount is sent.
const eventQuery = (route.query.event as string) || null;
const styleQuery = (route.query.style as string) || null;
const isEventOrder = !!eventQuery && !!styleQuery;
const eventOrder = ref<{ event: StyleEvent; style: StyleEventStyle } | null>(null);

// Form state
const designKind = ref<DesignReferenceKind | null>('catalog');
const designIdInput = ref('');
// Live validate + resolve the typed ID to a preview chip; the step only
// advances once the ID actually resolves to a design/fabric.
const {
  state: idLookup,
  style: resolvedStyle,
  retry: retryIdLookup,
} = useFashionIdLookup(designIdInput);
const designDescription = ref('');
const fabricHandling = ref<FabricHandling | null>(null);
const fabric = ref<RequestFabric | null>(null);
const showFabricPicker = ref(false);
const budgetKind = ref<'fixed' | 'open'>('fixed');
const budgetAmount = ref<string>('45000');
const deliveryDate = ref('');
const notes = ref('');

// Measurement profile to attach (defaults to user's default)
const measurementProfileId = ref<string | null>(null);
const showProfileSwitcher = ref(false);
const attachedProfile = computed(() =>
  measurementProfileId.value ? measurements.byId(measurementProfileId.value) : null,
);
const attachedComplete = computed(() =>
  attachedProfile.value ? completionPercent(attachedProfile.value) : 0,
);

onMounted(async () => {
  // `?tailor=` is the tailor's handle.
  const handle = route.query.tailor as string | undefined;
  if (handle) {
    try {
      tailor.value = await tailorsApi.detailByHandle(handle);
    } catch {
      tailor.value = null;
    }
  }
  // `?tailorId=` is the profile id, for a tailor with no handle (Style Day).
  const tailorId = route.query.tailorId as string | undefined;
  if (!tailor.value && tailorId) {
    try {
      tailor.value = await tailorsApi.detail(tailorId);
    } catch {
      tailor.value = null;
    }
  }
  // A pre-selected design means step 1 (what to sew) is already answered.
  if (preselectedDesignId.value) {
    designKind.value = 'catalog';
    step.value = 2;
    void loadPreselectedDesign(preselectedDesignId.value);
  }
  // A Style Day order fixes the style and the price before the flow starts.
  if (isEventOrder) {
    try {
      const res = await styleEventsApi.style(eventQuery!, styleQuery!);
      if (countdownParts(res.event.endsAt).ended) throw new Error('ended');
      eventOrder.value = res;
      budgetKind.value = 'fixed';
      budgetAmount.value = String(res.style.eventPrice);
      step.value = 2;
    } catch {
      ui.toast('That Style Day event is no longer open.', 'info');
      void router.replace('/marketplace');
      return;
    }
  }
  await measurements.load();
});

/** Load the pre-selected design's name for the review step; the id alone is enough to send. */
async function loadPreselectedDesign(id: string): Promise<void> {
  try {
    selectedDesign.value = await designsApi.detail(id);
  } catch (error) {
    console.error('[itta:sew-request:design]', error);
  }
}

// Seed measurementProfileId from the user's default once profiles are loaded
watch(
  () => measurements.defaultProfile,
  (def) => {
    if (!measurementProfileId.value && def) measurementProfileId.value = def.id;
  },
  { immediate: true },
);

function pickProfile(id: string) {
  measurementProfileId.value = id;
  showProfileSwitcher.value = false;
}

const providerName = computed(() => tailor.value?.name ?? 'this tailor');

const designOptions: Array<{
  kind: DesignReferenceKind;
  title: string;
  sub: string;
  tone: string;
  icon: 'grid' | 'tag' | 'camera' | 'edit';
}> = [
  {
    kind: 'catalog',
    title: 'Pick from a catalog',
    sub: "Choose from this tailor's designs",
    tone: 'bg-cui-accent/10',
    icon: 'grid',
  },
  {
    kind: 'fashion-id',
    title: 'Paste a Fashion ID',
    sub: 'e.g. ITT-D-4829',
    tone: 'bg-cui-accent/10',
    icon: 'tag',
  },
  {
    kind: 'upload',
    title: 'Upload reference photos',
    sub: 'Pictures of the style you want',
    tone: 'bg-cui-accent/10',
    icon: 'camera',
  },
  {
    kind: 'description',
    title: 'Describe in words',
    sub: "Tell the tailor what you're imagining",
    tone: 'bg-cui-panel',
    icon: 'edit',
  },
];

const fabricOptions: Array<{
  kind: FabricHandling;
  title: string;
  sub: string;
  tone: string;
  icon: 'cart' | 'gift' | 'tape';
}> = [
  {
    kind: 'market-purchase',
    title: 'Buy from marketplace',
    sub: 'Pick a fabric now, buy it once your order is paid',
    tone: 'bg-cui-accent/10',
    icon: 'cart',
  },
  {
    kind: 'own-fabric',
    title: 'I have my own fabric',
    sub: 'Ship your fabric to the tailor yourself',
    tone: 'bg-cui-accent/10',
    icon: 'gift',
  },
  {
    kind: 'tailor-sources',
    title: 'Tailor sources fabric',
    sub: 'Let the tailor select and buy',
    tone: 'bg-cui-accent/10',
    icon: 'tape',
  },
];

/** Buying from the marketplace opens the picker until a fabric is chosen. */
function pickFabricHandling(kind: FabricHandling) {
  fabricHandling.value = kind;
  if (kind === 'market-purchase' && !fabric.value) showFabricPicker.value = true;
}

function canAdvance(): boolean {
  if (step.value === 1) {
    if (!designKind.value) return false;
    // The ID must have RESOLVED (preview chip visible), a well-formed
    // but unknown code doesn't advance; the status line explains why.
    if (designKind.value === 'fashion-id') return idLookup.value === 'ok';
    if (designKind.value === 'description') return designDescription.value.trim().length > 5;
    // Choosing the photo path and sending nothing is the empty reference
    // this flow used to submit silently.
    if (designKind.value === 'upload') return referencePhotos.value.length > 0;
    return !!selectedDesign.value;
  }
  if (step.value === 2) {
    return fabricHandling.value === 'market-purchase' ? !!fabric.value : !!fabricHandling.value;
  }
  if (step.value === 3) {
    if (budgetKind.value === 'fixed') return Number(budgetAmount.value) > 0;
    return true;
  }
  return true;
}

function next() {
  if (!canAdvance()) return;
  if (step.value < total) {
    step.value += 1;
    window.scrollTo({ top: 0 });
  }
}
function back() {
  // When a design is pre-selected, step 1 is skipped, don't return to it.
  const minStep = preselectedDesignId.value || isEventOrder ? 2 : 1;
  if (step.value > minStep) {
    step.value -= 1;
    window.scrollTo({ top: 0 });
  } else {
    router.back();
  }
}

// Reference photos for the 'upload' design kind. `refs` carries the uploaded
// media ids; `referencePhotos` is the url list PhotoUploader v-models.
const referencePhotos = ref<string[]>([]);
const referencePhotoRefs = ref<{ id?: string; url: string }[]>([]);
function onReferenceRefs(refs: { id?: string; url: string }[]): void {
  referencePhotoRefs.value = refs;
}

const budgetSpec = computed<BudgetSpec>(() =>
  budgetKind.value === 'open'
    ? { kind: 'open' }
    : { kind: 'fixed', amount: Number(budgetAmount.value) || 0 },
);

// Build the design reference from the chosen kind, only carrying the
// kind-specific optional field (designId/photos are omitted server-side).
function buildDesignReference(): DesignReference {
  // Style Day: reference the event style by its Fashion ID when it was picked
  // from the catalogue, else describe it (the event carries the picture).
  if (eventOrder.value) {
    const { event, style } = eventOrder.value;
    return style.fashionId
      ? { kind: 'fashion-id', fashionId: style.fashionId as FashionId }
      : { kind: 'description', description: `${event.title}: ${style.title}` };
  }
  switch (designKind.value) {
    case 'fashion-id':
      // canAdvance guarantees a resolved style; submit the CANONICAL id.
      return { kind: 'fashion-id', fashionId: resolvedStyle.value!.fashionId };
    case 'description':
      return { kind: 'description', description: designDescription.value.trim() };
    case 'upload':
      // Send the uploaded media ids where we have them, falling back to the urls.
      return {
        kind: 'upload',
        photos: referencePhotoRefs.value.length
          ? referencePhotoRefs.value.map((r) => r.id ?? r.url)
          : referencePhotos.value,
      };
    case 'catalog':
    default:
      return {
        kind: 'catalog',
        designId: selectedDesign.value?.id ?? preselectedDesignId.value ?? undefined,
      };
  }
}

// The submit is owned by an Alova action hook; `loading` drives the button and
// the success/error follow-ups live in the hook callbacks below.
const {
  loading: submitting,
  send: sendCreate,
  onSuccess: onCreateSuccess,
  onError: onCreateError,
} = useRequest((payload: CreateDirectSewRequestInput) => directSewRequestsApi.create(payload), {
  immediate: false,
});

onCreateSuccess(() => {
  ui.toast(`Request sent to ${providerName.value}`, 'success');
  // Land on the list that now shows it. Dropping the user on the home page
  // left a just-submitted request with nowhere to be seen.
  void router.replace('/client/my-requests?tab=direct');
});
onCreateError(({ error }) =>
  toastUserError(ui, error, 'Could not send your sew request.', 'sew-request:create'),
);

function submit() {
  if (!tailor.value || submitting.value) return;
  const price = budgetSpec.value.amount ?? tailor.value.startingPrice;
  if (price > HIGH_VALUE_THRESHOLD && !isTierMet(auth.kyc, 1)) {
    showKycGate.value = true;
    return;
  }
  const payload: CreateDirectSewRequestInput = {
    providerId: tailor.value.id,
    designReference: buildDesignReference(),
    measurementProfileId: measurementProfileId.value ?? undefined,
    fabricHandling: fabricHandling.value as FabricHandling,
    fabric:
      fabricHandling.value === 'market-purchase' && fabric.value
        ? {
            listingId: fabric.value.listingId,
            quantity: fabric.value.quantity,
            variantId: fabric.value.variant?.id,
          }
        : undefined,
    budget: budgetSpec.value,
    desiredDeliveryDate: deliveryDate.value || undefined,
    deliveryAddressId: (!international.value && deliveryAddressId.value) || undefined,
    notes: notes.value.trim() || undefined,
  };
  if (eventOrder.value) {
    const { event, style } = eventOrder.value;
    if (countdownParts(event.endsAt).ended) {
      ui.toast('This Style Day event has just ended.', 'info');
      return;
    }
    payload.styleEvent = { eventId: event.id, styleId: style.id };
    // The server stores `styleEvent`, but the tailor inbox does not show it as
    // a field yet, so the event and its price also go in the notes.
    payload.notes = [
      styleDayNoteLine(event.title, style.title, formatNaira(style.eventPrice)),
      payload.notes,
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  if (international.value) {
    payload.shipping = { international: true, country: shipCountry.value };
    // The server ignores `shipping` on a server without diaspora support, so the destination also
    // goes in the notes: that is what the tailor can read today.
    payload.notes = [diasporaNoteLine(payload.shipping), payload.notes]
      .filter(Boolean)
      .join('\n\n');
  }
  void sendCreate(payload);
}
</script>

<template>
  <TopBar title="New sew request" back-fallback="/client" :show-back="false">
    <template #action>
      <button class="itta-top-bar-btn bg-cui-panel" aria-label="Back" @click="back">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-ink fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
    </template>
  </TopBar>

  <FullScreenStep :current="step" :total="total" :label="`STEP ${step} OF ${total}`">
    <template #title>
      <h1 v-if="step === 1" class="font-display text-2xl text-cui-ink mb-3.5">
        What should we sew?
      </h1>
      <h1 v-else-if="step === 2" class="font-display text-2xl text-cui-ink mb-3.5">
        How will fabric be handled?
      </h1>
      <h1 v-else-if="step === 3" class="font-display text-2xl text-cui-ink mb-3.5">
        Budget &amp; timeline
      </h1>
      <h1 v-else class="font-display text-2xl text-cui-ink mb-3.5">Review &amp; send</h1>
    </template>

    <!-- Step 1 -->
    <div v-if="step === 1" class="grid gap-2.5">
      <button
        v-for="opt in designOptions"
        :key="opt.kind"
        type="button"
        :class="[
          'bg-white border-[1.5px] rounded-card p-4 flex items-center gap-3.5 text-left transition-colors',
          designKind === opt.kind
            ? 'border-cui-accent bg-cui-accent/5'
            : 'border-cui-line hover:border-cui-accent',
        ]"
        @click="designKind = opt.kind"
      >
        <div :class="['w-11 h-11 rounded-[14px] grid place-items-center flex-shrink-0', opt.tone]">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 fill-none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <template v-if="opt.icon === 'grid'">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </template>
            <template v-else-if="opt.icon === 'tag'">
              <path
                d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"
              />
              <line x1="7" y1="7" x2="7.01" y2="7" />
            </template>
            <template v-else-if="opt.icon === 'camera'">
              <path
                d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
              />
              <circle cx="12" cy="13" r="4" />
            </template>
            <template v-else>
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
            </template>
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-cui-ink">{{ opt.title }}</div>
          <div class="text-xs text-cui-mute mt-0.5">{{ opt.sub }}</div>
        </div>
        <span
          :class="[
            'w-5 h-5 rounded-full border-2 grid place-items-center flex-shrink-0',
            designKind === opt.kind ? 'bg-cui-accent border-cui-accent' : 'border-cui-line',
          ]"
        >
          <svg
            v-if="designKind === opt.kind"
            viewBox="0 0 24 24"
            class="w-2.5 h-2.5 stroke-white fill-none"
            stroke-width="3"
            stroke-linecap="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      </button>

      <TailorDesignPicker
        v-if="designKind === 'catalog' && tailor"
        v-model="selectedDesign"
        :tailor-id="tailor.id"
      />

      <template v-if="designKind === 'fashion-id'">
        <AppInput
          v-model="designIdInput"
          label="Fashion ID"
          placeholder="ITT-D-XXXX"
          inputmode="text"
        />

        <!-- Resolved preview chip, proof the code names a real style. -->
        <div
          v-if="idLookup === 'ok' && resolvedStyle"
          class="mt-2 flex items-center gap-3 border border-cui-line rounded-card px-3 py-2.5 bg-white"
        >
          <div class="w-11 h-11 rounded-lg overflow-hidden bg-cui-panel relative shrink-0">
            <div class="absolute inset-0" :style="{ background: resolvedStyle.swatch }" />
            <img
              v-if="resolvedStyle.imageUrl"
              :src="resolvedStyle.imageUrl"
              alt=""
              class="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-cui-ink truncate">{{ resolvedStyle.label }}</div>
            <div class="text-xs text-cui-mute mt-0.5">
              <span class="uppercase tracking-wide">{{ resolvedStyle.kind }}</span>
              · <span class="tabular-nums">{{ resolvedStyle.fashionId }}</span>
            </div>
          </div>
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-cui-ok fill-none shrink-0"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <!-- Lookup status, says exactly why the step can't advance yet. -->
        <p v-if="idLookup === 'checking'" class="mt-1.5 text-xs text-cui-mute">Checking that ID…</p>
        <p v-else-if="idLookup === 'invalid'" class="mt-1.5 text-xs text-cui-warn">
          That doesn't look like a Fashion ID, codes read like ITT-D-4829.
        </p>
        <p v-else-if="idLookup === 'notfound'" class="mt-1.5 text-xs text-cui-warn">
          No design or fabric matches that ID. Double-check the code with whoever shared it.
        </p>
        <p v-else-if="idLookup === 'error'" class="mt-1.5 text-xs text-cui-body">
          Couldn't check that ID right now.
          <button
            type="button"
            class="font-bold text-cui-accent underline-offset-2 underline"
            @click="retryIdLookup"
          >
            Retry
          </button>
        </p>
      </template>
      <AppInput
        v-if="designKind === 'description'"
        v-model="designDescription"
        label="Describe it"
        placeholder="e.g. modern slim-cut senator, navy, pearl buttons"
      />

      <!-- Picking "Upload reference photos" used to submit an EMPTY
           reference: there was no upload step anywhere in the flow, and the
           review screen promised one that never came. Collect them here. -->
      <PhotoUploader
        v-if="designKind === 'upload'"
        v-model="referencePhotos"
        :max="4"
        kind="design"
        label="Reference photos"
        hint="Pictures of the style you want. Up to 4."
        @update:refs="onReferenceRefs"
      />
    </div>

    <!-- Step 2 -->
    <div v-if="step === 2" class="grid gap-2.5">
      <!-- Measurement profile attachment -->
      <div v-if="attachedProfile" class="bg-cui-accent/10 rounded-[14px] px-3.5 py-3">
        <div class="flex items-center gap-2.5">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-cui-accent-deep fill-none flex-shrink-0"
            stroke-width="2"
          >
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span class="text-xs text-cui-accent-deep font-medium flex-1 min-w-0 truncate">
            Measurement attached · {{ attachedProfile.label }}
            <span v-if="attachedComplete < 100" class="text-cui-warn"
              >({{ attachedComplete }}%)</span
            >
            <span v-else>✓</span>
          </span>
          <button
            type="button"
            class="text-xs text-cui-accent font-semibold hover:text-cui-accent-deep"
            @click="showProfileSwitcher = true"
          >
            Switch
          </button>
        </div>
        <div
          v-if="attachedComplete < 100"
          class="text-xs text-cui-accent-deep/80 mt-1.5 leading-relaxed"
        >
          This profile is partial, the tailor will see the missing fields.
          <RouterLink
            :to="`/client/profile/measurements/${attachedProfile.id}`"
            class="underline font-bold"
          >
            Finish measuring
          </RouterLink>
        </div>
      </div>

      <RouterLink
        v-else
        to="/client/profile/measurements"
        class="bg-cui-warn/10 border border-cui-warn/30 rounded-[14px] px-3.5 py-3 flex items-center gap-2.5"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-warn fill-none flex-shrink-0"
          stroke-width="2"
        >
          <path
            d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
          />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span class="text-xs text-cui-warn font-medium flex-1">
          No measurement profile yet, set one up first
        </span>
        <span class="text-cui-warn text-lg">›</span>
      </RouterLink>
      <button
        v-for="opt in fabricOptions"
        :key="opt.kind"
        type="button"
        :class="[
          'bg-white border-[1.5px] rounded-card p-4 flex items-center gap-3.5 text-left transition-colors',
          fabricHandling === opt.kind
            ? 'border-cui-accent bg-cui-accent/5'
            : 'border-cui-line hover:border-cui-accent',
        ]"
        @click="pickFabricHandling(opt.kind)"
      >
        <div :class="['w-11 h-11 rounded-[14px] grid place-items-center flex-shrink-0', opt.tone]">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 fill-none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <template v-if="opt.icon === 'cart'">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
            </template>
            <template v-else-if="opt.icon === 'gift'">
              <path
                d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"
              />
            </template>
            <template v-else>
              <path
                d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
              />
            </template>
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-cui-ink">{{ opt.title }}</div>
          <div class="text-xs text-cui-mute mt-0.5">
            {{ opt.sub.replace('the tailor', providerName) }}
          </div>
        </div>
        <span
          :class="[
            'w-5 h-5 rounded-full border-2 grid place-items-center flex-shrink-0',
            fabricHandling === opt.kind ? 'bg-cui-accent border-cui-accent' : 'border-cui-line',
          ]"
        >
          <svg
            v-if="fabricHandling === opt.kind"
            viewBox="0 0 24 24"
            class="w-2.5 h-2.5 stroke-white fill-none"
            stroke-width="3"
            stroke-linecap="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      </button>

      <div v-if="fabricHandling === 'market-purchase'" class="itta-card p-4">
        <FabricSummary v-if="fabric" :fabric="fabric">
          <button
            type="button"
            class="text-sm font-bold text-cui-accent shrink-0"
            @click="showFabricPicker = true"
          >
            Change
          </button>
        </FabricSummary>
        <button
          v-else
          type="button"
          class="itta-btn itta-btn-primary"
          @click="showFabricPicker = true"
        >
          Browse fabrics
        </button>
      </div>
    </div>

    <!-- Step 3 -->
    <div v-if="step === 3" class="grid gap-4">
      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5">Deliver to</span>
        <CountrySelect v-model="shipCountry" />
        <span v-if="international" class="block text-xs text-cui-mute mt-1.5">
          The tailor adds shipping to this country when they quote.
        </span>
      </label>
      <!-- Style Day: the price is the event's, not the client's to set. -->
      <div v-if="eventOrder" class="itta-card p-4 flex items-center gap-3">
        <img
          :src="eventOrder.style.imageUrl"
          alt=""
          class="w-14 h-[70px] rounded-[10px] object-cover object-top bg-cui-panel shrink-0"
        />
        <div class="min-w-0">
          <div class="text-xs font-medium text-cui-accent tracking-wider uppercase">
            {{ eventOrder.event.title }}
          </div>
          <div class="text-sm font-bold text-cui-ink truncate">{{ eventOrder.style.title }}</div>
          <div class="text-sm text-cui-ink mt-0.5">
            <span class="font-bold tabular-nums">{{
              formatNaira(eventOrder.style.eventPrice)
            }}</span>
            <span class="text-xs text-cui-mute"> event price</span>
          </div>
        </div>
      </div>
      <div v-else>
        <div class="text-xs font-medium text-cui-body mb-2">Budget</div>
        <div class="flex gap-2.5">
          <button
            type="button"
            :class="[
              'flex-1 py-3 rounded-btn text-sm font-bold border-[1.5px] transition-colors',
              budgetKind === 'fixed'
                ? 'bg-cui-accent text-white border-cui-accent'
                : 'bg-white text-cui-body border-cui-line',
            ]"
            @click="budgetKind = 'fixed'"
          >
            Fixed amount
          </button>
          <button
            type="button"
            :class="[
              'flex-1 py-3 rounded-btn text-sm font-bold border-[1.5px] transition-colors',
              budgetKind === 'open'
                ? 'bg-cui-accent text-white border-cui-accent'
                : 'bg-white text-cui-body border-cui-line',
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
          class="mt-3"
          label="Amount (NGN)"
          placeholder="45000"
        />
      </div>
      <AppInput v-model="deliveryDate" type="date" label="Desired delivery date" />
      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5">Notes (optional)</span>
        <textarea
          v-model="notes"
          rows="4"
          placeholder="Any details the tailor should know, fit preferences, fabric weight, deadlines…"
          class="w-full bg-white border border-cui-line rounded-btn px-4 py-3 text-sm text-cui-ink placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20"
        />
      </label>
    </div>

    <!-- Step 4, Review -->
    <div v-if="step === 4" class="grid gap-3">
      <div class="itta-card p-4">
        <div class="text-xs font-medium text-cui-accent tracking-wider mb-2">TO</div>
        <div class="text-sm font-bold text-cui-ink">{{ providerName }}</div>
        <div v-if="tailor" class="text-xs text-cui-mute">
          {{ tailor.location }} · {{ tailor.specialisms.join(' · ') }}
        </div>
      </div>
      <div class="itta-card p-4">
        <div class="text-xs font-medium text-cui-accent tracking-wider mb-2">DESIGN</div>
        <div class="text-sm text-cui-ink">
          <template v-if="eventOrder"
            >{{ eventOrder.event.title }}: {{ eventOrder.style.title }}</template
          >
          <template v-else-if="designKind === 'catalog'">{{
            selectedDesign?.title ?? `From ${providerName}'s catalog`
          }}</template>
          <template v-else-if="designKind === 'fashion-id'"
            >Fashion ID: {{ designIdInput || 'not entered' }}</template
          >
          <template v-else-if="designKind === 'upload'"
            >{{ referencePhotos.length }} reference photo{{
              referencePhotos.length === 1 ? '' : 's'
            }}</template
          >
          <template v-else-if="designKind === 'description'">{{
            designDescription || 'No description yet'
          }}</template>
        </div>
      </div>
      <div class="itta-card p-4">
        <div class="text-xs font-medium text-cui-accent tracking-wider mb-2">FABRIC</div>
        <template v-if="fabricHandling === 'market-purchase' && fabric">
          <FabricSummary :fabric="fabric" />
          <div class="text-xs text-cui-mute mt-2 leading-snug">
            Not part of your budget. You buy it after {{ providerName }} accepts and you pay for the
            order.
          </div>
        </template>
        <div v-else class="text-sm text-cui-ink capitalize">
          {{ fabricHandling?.replace(/-/g, ' ') }}
        </div>
      </div>
      <div class="itta-card p-4">
        <div class="text-xs font-medium text-cui-accent tracking-wider mb-2">MEASUREMENTS</div>
        <div v-if="attachedProfile" class="text-sm text-cui-ink">
          {{ attachedProfile.label }} ·
          <span :class="attachedComplete >= 100 ? 'text-cui-ok' : 'text-cui-warn'">
            {{ attachedComplete }}% complete
          </span>
        </div>
        <div v-else class="text-sm text-cui-err">
          No profile attached, set one up before sending.
        </div>
      </div>
      <div class="itta-card p-4">
        <div class="text-xs font-medium text-cui-accent tracking-wider mb-2">
          BUDGET &amp; TIMELINE
        </div>
        <div class="text-sm text-cui-ink">
          {{ budgetKind === 'open' ? 'Open to quote' : formatNaira(Number(budgetAmount) || 0) }}
          <span v-if="eventOrder" class="text-xs text-cui-mute">(event price)</span>
          <span v-if="deliveryDate"> · by {{ deliveryDate }}</span>
        </div>
        <div v-if="notes" class="text-xs text-cui-body mt-2 leading-relaxed">{{ notes }}</div>
      </div>
      <div v-if="!international" class="itta-card p-4">
        <div class="flex items-center justify-between mb-2">
          <div class="text-xs font-medium text-cui-accent tracking-wider">DELIVER TO</div>
          <button
            type="button"
            class="text-xs font-bold text-cui-accent"
            @click="showAddressSheet = true"
          >
            {{ deliveryAddress ? 'Change' : 'Add address' }}
          </button>
        </div>
        <div v-if="deliveryAddress" class="text-sm text-cui-ink">
          <span v-if="deliveryAddress.label" class="font-bold">{{ deliveryAddress.label }} · </span>
          {{ deliveryAddress.line1 }}, {{ deliveryAddress.city }}, {{ deliveryAddress.state }}
        </div>
        <div v-else class="text-sm text-cui-mute">
          No address yet. Add one so the tailor can include delivery in your order.
        </div>
      </div>
      <div v-if="international" class="itta-card p-4">
        <div class="text-xs font-medium text-cui-accent tracking-wider mb-2">DELIVERY</div>
        <div class="text-sm text-cui-ink">
          Shipped abroad to
          {{ shipCountry }}
        </div>
        <div class="text-xs text-cui-mute mt-1 leading-snug">
          Your budget is for the outfit. The tailor will add international shipping in their quote.
        </div>
      </div>
      <div class="text-xs text-cui-mute px-1">
        Your measurement profile is sent automatically. The tailor sees this exactly as shown.
      </div>
    </div>
  </FullScreenStep>

  <!-- Measurement profile switcher -->
  <AppBottomSheet
    v-model="showProfileSwitcher"
    title="Attach a measurement profile"
    sub="Pick which profile the tailor should sew to"
  >
    <div v-if="measurements.profiles.length === 0" class="text-center text-cui-mute text-sm py-4">
      No profiles saved yet.
    </div>
    <div v-else class="grid gap-2">
      <button
        v-for="p in measurements.profiles"
        :key="p.id"
        type="button"
        :class="[
          'w-full text-left bg-white border-[1.5px] rounded-card p-3.5 flex items-center gap-3 transition-colors',
          measurementProfileId === p.id
            ? 'border-cui-accent bg-cui-accent/5'
            : 'border-cui-line hover:border-cui-accent',
        ]"
        @click="pickProfile(p.id)"
      >
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-cui-ink flex items-center gap-1.5">
            {{ p.label }}
            <span
              v-if="p.isDefault"
              class="text-xs font-medium tracking-wide px-1.5 py-0.5 rounded bg-cui-accent/10 text-cui-accent-deep"
              >Default</span
            >
          </div>
          <div class="text-xs text-cui-mute mt-0.5">
            {{ Object.values(p.values).filter((v) => v != null).length }} of
            {{ ZONES.length }} measured ·
            {{ p.unitPreference }}
          </div>
        </div>
        <span
          :class="[
            'w-5 h-5 rounded-full border-2 grid place-items-center flex-shrink-0',
            measurementProfileId === p.id ? 'bg-cui-accent border-cui-accent' : 'border-cui-line',
          ]"
        >
          <svg
            v-if="measurementProfileId === p.id"
            viewBox="0 0 24 24"
            class="w-2.5 h-2.5 stroke-white fill-none"
            stroke-width="3"
            stroke-linecap="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      </button>
    </div>
    <RouterLink
      to="/client/profile/measurements"
      class="block mt-3 text-center text-sm font-bold text-cui-accent py-2"
      @click="showProfileSwitcher = false"
    >
      + Create a new profile
    </RouterLink>
  </AppBottomSheet>

  <BottomActionBar
    v-if="step < total"
    label="Continue"
    variant="primary"
    :disabled="!canAdvance()"
    @click="next"
  />
  <BottomActionBar
    v-else
    label="Send sew request"
    variant="gold"
    :loading="submitting"
    @click="submit"
  />
  <FabricPickerSheet v-model="showFabricPicker" @select="fabric = $event" />
  <KycGateModal v-model="showKycGate" :required="1" action="place this order" />
  <AddressSelectSheet
    v-if="!international"
    v-model="showAddressSheet"
    confirm-label="Use this address"
    @select="pickDeliveryAddress"
  />
</template>

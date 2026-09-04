<script setup lang="ts">
// Seller product editor — handles BOTH new and edit, the same way
// SellerRentalEditorPage does. Cropper-driven photo step (1:1 market spec
// from media-spec), pricing + size rows, KYC Tier 1 gate before publish.
//
// Edit mode existed nowhere before 2026-08-22: `sellerProductsApi.detail`
// and `.update` were written and never called, and there was no route. A
// seller who published a wrong price could only delist and start again.
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import TargetGenderPicker from '@/components/ui/TargetGenderPicker.vue';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import { sellerProductsApi } from '@/services/api/sellers';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { defaultTargetGender } from '@/utils/content-pref';
import type { MarketKind, TargetGender } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

/** Present => editing an existing listing. */
const productId = computed(() => (route.params.id as string | undefined) ?? null);
const isEdit = computed(() => Boolean(productId.value));
const loading = ref(false);
/** The listing exists but couldn't be loaded — never show an empty form as if it were the listing. */
const loadFailed = ref(false);

const kind = ref<MarketKind>('ready-made');
const name = ref('');
const category = ref('');
const priceInput = ref('');
const unit = ref('');
const sizesInput = ref('S, M, L, XL');
const photos = ref<string[]>([]);
const photoRefs = ref<{ id?: string; url: string }[]>([]);
const targetGender = ref<TargetGender>(defaultTargetGender(auth.user?.gender));
// Public visibility of the sold-count + rating row on the card. The two are
// tied, one switch, both follow. Defaults on for new listings.
const showSocialProof = ref(true);

const kycGate = ref(false);

// Hydrate the form when editing. A failure here must NOT leave a blank form
// that would overwrite the real listing with empty values on save.
async function loadExisting(): Promise<void> {
  const id = productId.value;
  if (!id) return;
  loading.value = true;
  try {
    const p = await sellerProductsApi.detail(id);
    kind.value = p.kind;
    name.value = p.name ?? '';
    category.value = p.category ?? '';
    priceInput.value = p.price != null ? String(p.price) : '';
    unit.value = p.unit ?? '';
    sizesInput.value = (p.sizes ?? []).join(', ');
    targetGender.value = p.targetGender ?? targetGender.value;
    showSocialProof.value = p.showSocialProof ?? true;
    const urls = p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : [];
    photos.value = [...urls];
    // Existing images already live server-side; keep their urls so an
    // untouched photo set round-trips instead of being wiped.
    photoRefs.value = urls.map((url) => ({ url }));
    loadFailed.value = false;
  } catch (err) {
    loadFailed.value = true;
    toastUserError(ui, err, "Couldn't load that listing.", 'seller:product-load');
  } finally {
    loading.value = false;
  }
}
void loadExisting();

const price = computed(() => Number(priceInput.value) || 0);
const photoIds = computed(() =>
  photoRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id)),
);
/**
 * On create every photo is freshly uploaded, so `imageIds` is the whole set.
 * On edit, photos already on the listing have no upload id — they came back
 * as urls — so requiring ids would block saving a listing whose photos were
 * left alone. Fall back to the urls we hold.
 */
const imagePayload = computed(() => (photoIds.value.length ? photoIds.value : photos.value));
const canSave = computed(
  () =>
    name.value.trim().length > 1 &&
    category.value.trim().length > 1 &&
    price.value > 0 &&
    imagePayload.value.length > 0 &&
    !loadFailed.value,
);
const isAccessory = computed(() => kind.value === 'accessory');

function buildPayload() {
  return {
      kind: kind.value,
      category: category.value.trim(),
      name: name.value.trim(),
      price: price.value,
      unit: unit.value.trim() || undefined,
      sizes:
        kind.value === 'ready-made'
          ? sizesInput.value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    imageIds: imagePayload.value,
    targetGender: targetGender.value,
    showSocialProof: showSocialProof.value,
  };
}

const saving = ref(false);

async function save() {
  if (!isTierMet(auth.kyc, 1)) {
    kycGate.value = true;
    return;
  }
  if (!canSave.value || saving.value) return;
  saving.value = true;
  try {
    const id = productId.value;
    if (id) {
      await sellerProductsApi.update(id, buildPayload());
      ui.toast('Listing updated', 'success');
    } else {
      await sellerProductsApi.create(buildPayload());
      ui.toast('Listing published', 'success');
    }
    await router.replace('/seller/products');
  } catch (err) {
    toastUserError(ui, err, isEdit.value ? 'Could not save changes' : 'Could not publish');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <TopBar :title="isEdit ? 'Edit listing' : 'New listing'" back-fallback="/seller/products" />

  <p v-if="loading" class="px-5 py-6 text-sm text-ink-3">Loading listing…</p>

  <!-- Never render the form over a failed load: saving would overwrite the
       real listing with blank values. -->
  <section v-else-if="loadFailed" class="px-5 py-6">
    <div class="bg-white border border-cui-err/30 rounded-card px-4 py-4 text-sm">
      <div class="font-bold text-cui-err mb-1">Couldn't load this listing</div>
      <p class="text-ink-2 leading-relaxed">
        Editing is unavailable until it loads. Go back and try again.
      </p>
    </div>
  </section>

  <section v-else class="px-5 py-5 grid gap-5 bg-white">
    <!-- Kind -->
    <div>
      <span class="block text-xs font-bold text-ink-2 mb-1.5">Listing type</span>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="opt in ['ready-made', 'accessory'] as MarketKind[]"
          :key="opt"
          type="button"
          :class="[
            'py-2.5 rounded-btn border text-xs font-bold capitalize transition-colors',
            kind === opt
              ? 'border-navy-1 bg-navy-1/[0.04] text-navy-1'
              : 'border-line/50 text-ink-2 hover:bg-warm/40',
          ]"
          @click="kind = opt"
        >
          {{ opt.replace('-', ' ') }}
        </button>
      </div>
    </div>

    <PhotoUploader
      v-model="photos"
      :max="6"
      kind="market-product"
      label="Photos"
      hint="Square photos, first one is the cover. Up to 6."
      @update:refs="(refs) => (photoRefs = refs)"
    />

    <AppInput v-model="name" label="Product name" placeholder="e.g. Royal embroidered agbada" />

    <AppInput v-model="category" label="Category" placeholder="Agbada · Kaftan · Senator · Cap…" />

    <div class="grid grid-cols-2 gap-3">
      <AppInput
        v-model="priceInput"
        type="text"
        inputmode="numeric"
        label="Price (NGN)"
        placeholder="45000"
      />
      <AppInput
        v-model="unit"
        label="Unit (optional)"
        :placeholder="isAccessory ? 'each' : 'set'"
      />
    </div>

    <AppInput
      v-if="!isAccessory"
      v-model="sizesInput"
      label="Sizes (comma-separated)"
      placeholder="S, M, L, XL, XXL"
    />

    <TargetGenderPicker
      v-model="targetGender"
      label="Audience"
      hint='Helps Clients see content that matches their preference. Pick "unisex" if your piece works for everyone.'
    />

    <!-- Social-proof visibility. Sold count and rating are bundled: one
         switch hides or shows the row as a whole on every product card. -->
    <label class="flex items-start justify-between gap-3 cursor-pointer select-none">
      <span class="min-w-0">
        <span class="block text-xs font-bold text-ink-2">Show sold count + rating</span>
        <span class="block text-[11px] text-ink-3 mt-0.5 leading-snug">
          Visible together on your product card. Turn off to hide both.
        </span>
      </span>
      <span class="relative inline-flex h-6 w-10 shrink-0 mt-0.5">
        <input v-model="showSocialProof" type="checkbox" class="peer sr-only" />
        <span
          class="absolute inset-0 rounded-full bg-line/60 transition-colors peer-checked:bg-navy-1"
        />
        <span
          class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"
        />
      </span>
    </label>
  </section>

  <BottomActionBar
    v-if="!loading && !loadFailed"
    :label="isEdit ? 'Save changes' : 'Publish listing'"
    variant="primary"
    :disabled="!canSave"
    :loading="saving"
    @click="save"
  />

  <KycGateModal
    v-model="kycGate"
    :required="1"
    :action="isEdit ? 'edit a listing' : 'list a product'"
  />
</template>

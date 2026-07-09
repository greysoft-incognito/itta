<script setup lang="ts">
// Seller product create flow. Cropper-driven photo step (1:1 market spec
// from media-spec), pricing + size rows, KYC Tier 1 gate before publish.
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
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

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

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
// tied — one switch, both follow. Defaults on for new listings.
const showSocialProof = ref(true);

const kycGate = ref(false);

const price = computed(() => Number(priceInput.value) || 0);
const photoIds = computed(() =>
  photoRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id)),
);
const canSave = computed(
  () =>
    name.value.trim().length > 1 &&
    category.value.trim().length > 1 &&
    price.value > 0 &&
    photoIds.value.length > 0,
);
const isAccessory = computed(() => kind.value === 'accessory');

const { send: doCreate, loading: saving } = useRequest(
  () =>
    sellerProductsApi.create({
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
      imageIds: photoIds.value,
      targetGender: targetGender.value,
      showSocialProof: showSocialProof.value,
    }),
  { immediate: false },
);

async function save() {
  if (!isTierMet(auth.kyc, 1)) {
    kycGate.value = true;
    return;
  }
  if (!canSave.value || saving.value) return;
  try {
    await doCreate();
    ui.toast('Listing published', 'success');
    await router.replace('/seller/products');
  } catch (err) {
    toastUserError(ui, err, 'Could not publish');
  }
}
</script>

<template>
  <TopBar title="New listing" back-fallback="/seller/products" />

  <section class="px-5 py-5 grid gap-5 bg-white">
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
    label="Publish listing"
    variant="primary"
    :disabled="!canSave"
    :loading="saving"
    @click="save"
  />

  <KycGateModal v-model="kycGate" :required="1" action="list a product" />
</template>

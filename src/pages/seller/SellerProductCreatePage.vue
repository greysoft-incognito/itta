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
import KycGateModal from '@/components/domain/KycGateModal.vue';
import { sellerProductsApi } from '@/services/api/sellers';
import { isTierMet } from '@/services/api/kyc';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import type { MarketKind, TargetGender } from '@/types/domain';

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
const targetGender = ref<TargetGender | ''>('');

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
      targetGender: targetGender.value || undefined,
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
    ui.toast(err instanceof Error ? err.message : 'Could not publish', 'error');
  }
}
</script>

<template>
  <TopBar title="New listing" back-fallback="/seller/products" />

  <section class="px-5 py-5 grid gap-5">
    <!-- Kind -->
    <div>
      <span class="block text-xs font-bold text-ink-2 mb-1.5">Listing type</span>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="opt in (['ready-made', 'accessory'] as MarketKind[])"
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

    <AppInput
      v-model="category"
      label="Category"
      placeholder="Agbada · Kaftan · Senator · Cap…"
    />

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

    <div>
      <span class="block text-xs font-bold text-ink-2 mb-1.5">Audience tag</span>
      <p class="text-[11px] text-ink-3 mb-2 leading-relaxed">
        Helps Clients see content that matches their preference. Pick "unisex" if your piece
        works for everyone.
      </p>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="opt in (['female', 'male', 'unisex'] as TargetGender[])"
          :key="opt"
          type="button"
          :class="[
            'py-2.5 rounded-btn border text-xs font-bold capitalize transition-colors',
            targetGender === opt
              ? 'border-gold bg-gold-light text-gold-dark'
              : 'border-line/50 text-ink-2 hover:bg-warm/40',
          ]"
          @click="targetGender = opt"
        >
          {{ opt === 'female' ? "Women's" : opt === 'male' ? "Men's" : 'Unisex' }}
        </button>
      </div>
    </div>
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

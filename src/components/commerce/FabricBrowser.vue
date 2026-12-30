<script setup lang="ts">
// Marketplace fabrics: search, open one, choose its colour and quantity.
import { computed, ref } from 'vue';
import { usePagination } from '@/services/alova';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import QuantityStepper from '@/components/ui/QuantityStepper.vue';
import VariantPicker from '@/components/product/VariantPicker.vue';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { marketApi } from '@/services/api/market';
import { formatNaira } from '@/utils/format';
import { marketImageFor } from '@/utils/images';
import type { MarketProduct, RequestFabric } from '@/types/domain';

const emit = defineEmits<{ select: [fabric: RequestFabric] }>();

const search = ref('');
const {
  data: fabrics,
  loading,
  error,
  page,
  isLastPage,
  fetching,
  reload,
} = usePagination(
  (page, perPage) =>
    marketApi.list({
      kind: 'fabric',
      search: search.value.trim() || undefined,
      page,
      perPage,
    }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 12,
    watchingStates: [search],
    debounce: [300],
  },
);
const canLoadMore = computed(() => !isLastPage.value && !fetching.value && !loading.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

const chosen = ref<MarketProduct | null>(null);
const variantId = ref<string | null>(null);
const quantity = ref(1);

function open(fabric: MarketProduct) {
  chosen.value = fabric;
  variantId.value = fabric.variants?.[0]?.id ?? null;
  quantity.value = 1;
}

function confirm() {
  const fabric = chosen.value;
  if (!fabric) return;

  const variant = fabric.variants?.find((v) => v.id === variantId.value);

  emit('select', {
    listingId: fabric.id,
    name: fabric.name,
    imageUrl: marketImageFor(fabric),
    unitPrice: fabric.price,
    unit: fabric.unit ?? null,
    quantity: quantity.value,
    variant: variant ? { id: variant.id, label: variant.label } : null,
  });
}
</script>

<template>
  <div v-if="chosen" class="grid gap-4">
    <button
      type="button"
      class="justify-self-start text-sm font-bold text-cui-accent"
      @click="chosen = null"
    >
      ‹ All fabrics
    </button>
    <div class="flex gap-3.5">
      <img
        :src="marketImageFor(chosen)"
        :alt="chosen.name"
        class="w-28 h-28 rounded-card object-cover bg-cui-panel shrink-0"
      />
      <div class="min-w-0">
        <div class="text-sm font-bold text-cui-ink">{{ chosen.name }}</div>
        <div class="text-sm text-cui-ink mt-1 tabular-nums">
          {{ formatNaira(chosen.price) }}
          <span v-if="chosen.unit" class="text-xs text-cui-mute">per {{ chosen.unit }}</span>
        </div>
        <div class="text-xs text-cui-mute mt-1">
          by {{ chosen.sellerName
          }}<template v-if="chosen.sellerLocation"> · {{ chosen.sellerLocation }}</template>
        </div>
      </div>
    </div>
    <VariantPicker
      v-if="chosen.variants?.length"
      v-model="variantId"
      :variants="chosen.variants"
      label="Colourway"
    />
    <div class="flex items-center justify-between">
      <span class="text-xs font-bold text-cui-body">Quantity ({{ chosen.unit ?? 'unit' }})</span>
      <QuantityStepper v-model="quantity" />
    </div>
    <AppButton @click="confirm">
      Use this fabric · {{ formatNaira(chosen.price * quantity) }}
    </AppButton>
  </div>

  <!-- Hidden rather than unmounted, so going back keeps the list and its scroll. -->
  <div v-show="!chosen">
    <AppInput v-model="search" placeholder="Search fabrics" aria-label="Search fabrics" />
    <div class="mt-3 h-[52vh] overflow-y-auto overscroll-contain -mr-2 pr-2">
      <div class="grid grid-cols-2 gap-3">
        <button
          v-for="fabric in fabrics"
          :key="fabric.id"
          type="button"
          class="text-left min-w-0"
          @click="open(fabric)"
        >
          <img
            :src="marketImageFor(fabric)"
            :alt="fabric.name"
            loading="lazy"
            class="w-full aspect-square rounded-card object-cover bg-cui-panel"
          />
          <div class="text-sm font-semibold text-cui-ink truncate mt-1.5">{{ fabric.name }}</div>
          <div class="text-xs text-cui-body tabular-nums">
            {{ formatNaira(fabric.price)
            }}<template v-if="fabric.unit">/{{ fabric.unit }}</template>
          </div>
        </button>
        <template v-if="loading">
          <AppSkeleton v-for="n in 4" :key="n" h="h-40" rounded="lg" />
        </template>
      </div>
      <div v-if="error && !loading" class="py-10 text-center text-sm text-cui-mute">
        Couldn't load fabrics.
        <button type="button" class="font-bold text-cui-accent" @click="reload()">Retry</button>
      </div>
      <p v-else-if="!loading && !fabrics.length" class="py-10 text-center text-sm text-cui-mute">
        No fabrics match that search.
      </p>
      <div ref="sentinel" class="h-1" />
    </div>
  </div>
</template>

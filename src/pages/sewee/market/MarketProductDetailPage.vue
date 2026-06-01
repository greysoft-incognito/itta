<script setup lang="ts">
// Marketplace product page — e-commerce layout shared across ready-made / fabric / accessory.
// Carousel up, details below: title · rating · sold · price · variants · size · qty · total.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import ProductCarousel from '@/components/product/ProductCarousel.vue';
import RatingStars from '@/components/product/RatingStars.vue';
import VariantPicker from '@/components/product/VariantPicker.vue';
import ProductReviewsSection from '@/components/product/ProductReviewsSection.vue';
import RelatedProductsRail, {
  type RelatedItem,
} from '@/components/product/RelatedProductsRail.vue';
import { marketApi } from '@/services/api/market';
import { fashionersApi } from '@/services/api/fashioners';
import { findProductReviews, relatedMarketProducts } from '@/data/mock';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import type { MarketProduct, Fashioner, ProductReview } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const product = ref<MarketProduct | null>(null);
const reviews = ref<ProductReview[]>([]);
const related = ref<RelatedItem[]>([]);
const loading = ref(true);

const quantity = ref(1);
const chosenSize = ref<string | null>(null);
const chosenVariant = ref<string | null>(null);

const showShipSheet = ref(false);
const fashioners = ref<Fashioner[]>([]);
const chosenFashionerId = ref<string | null>(null);

onMounted(async () => {
  loading.value = true;
  product.value = await marketApi.detail(route.params.id as string);
  if (product.value) {
    if (product.value.variants?.length) chosenVariant.value = product.value.variants[0].id;
    reviews.value = findProductReviews(product.value.id);
    related.value = relatedMarketProducts(product.value).map((p) => ({
      id: p.id,
      title: p.name,
      price: p.price,
      swatch: p.swatch,
      imageUrl: p.imageUrl,
      rating: p.rating,
      kind: 'market',
    }));
    if (product.value.kind === 'fabric') {
      fashioners.value = await fashionersApi.list();
    }
  }
  loading.value = false;
});

const kindLabel = computed(() => {
  const k = product.value?.kind;
  return k === 'ready-made' ? 'Ready-made' : k === 'fabric' ? 'Fabric' : 'Accessory';
});
const images = computed(() => {
  const p = product.value;
  if (!p) return [];
  if (p.images?.length) return p.images;
  if (p.imageUrl) return [p.imageUrl];
  return [squareImage(`market-${p.id}`)];
});
const quantityLabel = computed(() =>
  product.value?.kind === 'fabric' ? (product.value.unit ?? 'unit') : 'qty',
);
const needsSize = computed(() => product.value?.kind === 'ready-made' && !!product.value.sizes?.length);
const total = computed(() => (product.value ? product.value.price * quantity.value : 0));
const canBuy = computed(() => !needsSize.value || !!chosenSize.value);

function copyId() {
  if (!product.value) return;
  void navigator.clipboard?.writeText(product.value.fashionId);
  ui.toast('Fashion ID copied', 'success');
}
function inc() {
  quantity.value++;
}
function dec() {
  if (quantity.value > 1) quantity.value--;
}
function buy() {
  if (!product.value || !canBuy.value) return;
  if (product.value.kind === 'fabric') {
    showShipSheet.value = true;
    return;
  }
  ui.toast(`${product.value.name} added to your orders`, 'success');
  void router.push('/sewee/orders');
}
function confirmShip() {
  showShipSheet.value = false;
  ui.toast('Fabric on its way to your fashioner', 'success');
  void router.push('/sewee/orders');
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="product">
    <!-- Fixed-floating nav — chips overlay the carousel, snap at viewport top throughout scroll -->
    <header
      class="fixed top-0 inset-x-0 z-30 px-5 pb-2 flex items-center justify-between"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <BackButton tone="chip" fallback="/marketplace" />
      <span class="w-9 h-9" />
    </header>

    <!-- Carousel -->
    <ProductCarousel
      :images="images"
      :swatch="product.swatch"
      :alt="product.name"
      ratio="square"
    />

    <!-- Title + chips + rating row -->
    <section class="px-5 pt-4 pb-3">
      <div class="flex items-center gap-2 mb-1.5">
        <span
          class="text-[9px] font-extrabold tracking-wider uppercase bg-navy-1 text-white px-2 py-0.5 rounded-md"
        >
          {{ kindLabel }}
        </span>
        <span
          class="text-[9px] font-extrabold tracking-wider uppercase bg-warm text-ink-2 px-2 py-0.5 rounded-md"
        >
          {{ product.category }}
        </span>
        <button
          type="button"
          class="ml-auto text-[10px] font-bold text-navy-4 hover:text-navy-1 flex items-center gap-1.5"
          @click="copyId"
        >
          {{ product.fashionId }}
          <svg
            viewBox="0 0 24 24"
            class="w-3 h-3 stroke-navy-4 fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        </button>
      </div>
      <h2 class="font-display text-2xl font-extrabold text-ink-1 leading-tight">
        {{ product.name }}
      </h2>
      <div class="flex items-center gap-3 mt-2">
        <RatingStars
          v-if="product.rating != null"
          :value="product.rating"
          :count="product.reviewCount ?? reviews.length"
          size="sm"
        />
        <span v-if="product.soldCount" class="text-[11px] text-ink-3">
          · <span class="font-bold text-ink-1">{{ product.soldCount.toLocaleString() }}</span> sold
        </span>
      </div>
      <div class="mt-3 flex items-baseline gap-2">
        <span class="font-display text-3xl font-extrabold text-navy-1">
          {{ formatNaira(product.price) }}
        </span>
        <span v-if="product.kind === 'fabric' && product.unit" class="text-xs text-ink-3">
          per {{ product.unit }}
        </span>
      </div>
      <div class="mt-1 text-[12px] text-ink-3">
        by <span class="font-bold text-ink-1">{{ product.sellerName }}</span
        ><template v-if="product.sellerLocation"> · {{ product.sellerLocation }}</template>
      </div>
    </section>

    <!-- Color / material variants -->
    <section v-if="product.variants?.length" class="px-5 py-3 border-t border-line">
      <VariantPicker
        v-model="chosenVariant"
        :variants="product.variants"
        :label="product.kind === 'fabric' ? 'Colourway' : 'Color'"
      />
    </section>

    <!-- Size (ready-made) -->
    <section v-if="needsSize" class="px-5 py-4 border-t border-line">
      <div class="flex items-center justify-between mb-2.5">
        <span class="text-xs font-bold text-ink-2">
          Size <span class="text-ink-3 font-medium">· {{ chosenSize ?? 'Pick one' }}</span>
        </span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="s in product.sizes"
          :key="s"
          type="button"
          :class="[
            'min-w-[44px] px-3 py-2 rounded-btn text-sm font-bold border-[1.5px] transition-colors tap-press',
            chosenSize === s
              ? 'bg-navy-1 text-white border-navy-1'
              : 'bg-white text-ink-2 border-line hover:border-gold',
          ]"
          @click="chosenSize = s"
        >
          {{ s }}
        </button>
      </div>
    </section>

    <!-- Quantity + total -->
    <section class="px-5 py-4 border-t border-line">
      <div class="flex items-center justify-between mb-3">
        <div class="text-xs font-bold text-ink-2 capitalize">Quantity ({{ quantityLabel }})</div>
        <div class="flex items-center gap-3">
          <button type="button" class="w-9 h-9 rounded-full bg-warm grid place-items-center" @click="dec">
            <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 stroke-navy-1 fill-none" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <span class="font-extrabold text-lg w-6 text-center tabular-nums">{{ quantity }}</span>
          <button type="button" class="w-9 h-9 rounded-full bg-navy-1 grid place-items-center" @click="inc">
            <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 stroke-white fill-none" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
      </div>
      <div class="flex items-center justify-between p-4 bg-warm rounded-card">
        <span class="text-xs font-bold text-ink-2">TOTAL</span>
        <span class="text-2xl font-extrabold font-display text-navy-1">{{ formatNaira(total) }}</span>
      </div>
    </section>

    <!-- About -->
    <section class="px-5 py-5 border-t border-line">
      <h3 class="text-xs font-bold text-ink-3 tracking-wider mb-2">ABOUT</h3>
      <p class="text-sm text-ink-2 leading-relaxed">
        From <strong class="text-ink-1">{{ product.sellerName }}</strong
        ><template v-if="product.sellerLocation"> in {{ product.sellerLocation }}</template>.
        <template v-if="product.kind === 'fabric'"
          >Ships within 2–3 days to your fashioner or your address.</template
        >
        <template v-else-if="product.kind === 'ready-made'"
          >Finished garment, ready to wear. Ships within 2–4 days.</template
        >
        <template v-else>Handmade accessory. Ships within 2–4 days.</template>
      </p>
    </section>

    <!-- Reviews -->
    <ProductReviewsSection
      :reviews="reviews"
      :average-rating="product.rating"
      :review-count="product.reviewCount"
    />

    <!-- Related -->
    <RelatedProductsRail :items="related" title="More like this" />

    <div class="h-32" />

    <!-- Sticky CTA -->
    <div
      class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent"
    >
      <AppButton variant="primary" :disabled="!canBuy" @click="buy">
        <template v-if="product.kind === 'fabric'">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-white fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="1" y="3" width="15" height="13" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
          Buy &amp; ship to fashioner
        </template>
        <template v-else>
          {{ needsSize && !chosenSize ? 'Select a size' : `Buy now · ${formatNaira(total)}` }}
        </template>
      </AppButton>
    </div>

    <!-- Ship-to sheet (fabric only) -->
    <AppBottomSheet
      v-model="showShipSheet"
      title="Ship to fashioner"
      sub="Pick which fashioner should receive this fabric"
    >
      <div class="grid gap-2 max-h-[300px] overflow-y-auto pr-1">
        <button
          v-for="f in fashioners.slice(0, 5)"
          :key="f.id"
          type="button"
          :class="[
            'flex items-center gap-3 p-3 rounded-card border-[1.5px] transition-colors text-left',
            chosenFashionerId === f.id ? 'border-navy-1 bg-navy-1/[0.03]' : 'border-line hover:border-gold',
          ]"
          @click="chosenFashionerId = f.id"
        >
          <AppAvatar :name="f.name" size="sm" tone="warm" />
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-ink-1 truncate">{{ f.name }}</div>
            <div class="text-[11px] text-ink-3 truncate">{{ f.location }}</div>
          </div>
        </button>
      </div>
      <AppButton variant="primary" class="mt-4" :disabled="!chosenFashionerId" @click="confirmShip">
        Confirm shipment ({{ formatNaira(total) }})
      </AppButton>
    </AppBottomSheet>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Product not found.</main>
</template>

<script setup lang="ts">
// Marketplace product page, e-commerce layout shared across ready-made / fabric / accessory.
// Carousel up, details below: title · rating · sold · price · variants · size · qty · total.
import { computed, ref, watch } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useWatcher, useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import MarketProductDetailSkeleton from '@/components/skeletons/MarketProductDetailSkeleton.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import ProductCarousel from '@/components/product/ProductCarousel.vue';
import VariantPicker from '@/components/product/VariantPicker.vue';
import ProductReviewsSection from '@/components/product/ProductReviewsSection.vue';
import ShareDropdown from '@/components/product/ShareDropdown.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import RelatedProductsRail, {
  type RelatedItem,
} from '@/components/product/RelatedProductsRail.vue';
import { marketApi } from '@/services/api/market';
import { tailorsApi } from '@/services/api/tailors';
import { productReviewsApi } from '@/services/api/product-reviews';
import { useMarketCheckout } from '@/composables/useMarketCheckout';
import AddressSelectSheet from '@/components/commerce/AddressSelectSheet.vue';
import { useUiStore } from '@/stores/ui';
import { useCartStore } from '@/stores/cart';
import { formatNaira } from '@/utils/format';
import { marketImageFor } from '@/utils/images';
import { copyToClipboard } from '@/utils/clipboard';
import { useHeroScrollProgress } from '@/composables/useHeroScrollProgress';
import type { MarketProduct } from '@/types/domain';

const route = useRoute();
const ui = useUiStore();
const cart = useCartStore();

const id = computed(() => route.params.id as string);

// Detail: starts null; a 404 throws so `data` stays null → template's v-else
// renders the "Product not found" state.
const { data: product, loading } = useWatcher(() => marketApi.detail(id.value), [id], {
  immediate: true,
});

// Related products from the API, mapped to the rail's RelatedItem shape.
const { data: relatedRaw } = useWatcher(() => marketApi.related(id.value), [id], {
  immediate: true,
  initialData: [] as MarketProduct[],
});
const related = computed<RelatedItem[]>(() =>
  relatedRaw.value.map((p) => ({
    id: p.id,
    title: p.name,
    price: p.price,
    swatch: p.swatch,
    imageUrl: p.imageUrl,
    images: p.images,
    rating: p.rating,
    kind: 'market',
  })),
);

// Reviews from the API, keyed on the route id so they refresh on param navigation.
// `'market'` is the right reviewable type for marketplace listings (fabric ones use
// the same marketplace pipeline, so they're still reviewed as `'market'` here).
// Returns `Paginated<Review>`, unwrap `.data` for the template's array prop.
const { data: reviewsRes } = useWatcher(() => productReviewsApi.list('market', id.value), [id], {
  immediate: true,
});
const reviews = computed(() => reviewsRes.value?.data ?? []);

const quantity = ref(1);
const chosenSize = ref<string | null>(null);
const chosenVariant = ref<string | null>(null);

const showShipSheet = ref(false);
const chosenTailorId = ref<string | null>(null);

// Tailors list for the fabric ship-to sheet; only sent on demand.
// `tailorsApi.list()` returns `Paginated<Tailor>`, unwrap `.data` for the template.
const { data: tailorsRes, send: loadTailors } = useRequest(() => tailorsApi.list({ perPage: 50 }), {
  immediate: false,
});
const tailors = computed(() => tailorsRes.value?.data ?? []);

// Derive view state once the product resolves.
watch(
  product,
  (p) => {
    if (!p) return;
    if (p.variants?.length) chosenVariant.value = p.variants[0].id;
    if (p.kind === 'fabric') void loadTailors();
  },
  { immediate: true },
);

const kindLabel = computed(() => {
  const k = product.value?.kind;
  return k === 'ready-made' ? 'Ready-made' : k === 'fabric' ? 'Fabric' : 'Accessory';
});
const images = computed(() => {
  const p = product.value;
  if (!p) return [];
  if (p.images?.length) return p.images;
  return [marketImageFor(p)];
});
const quantityLabel = computed(() =>
  product.value?.kind === 'fabric' ? (product.value.unit ?? 'unit') : 'qty',
);
const needsSize = computed(
  () => product.value?.kind === 'ready-made' && !!product.value.sizes?.length,
);
const total = computed(() => (product.value ? product.value.price * quantity.value : 0));
const canBuy = computed(() => !needsSize.value || !!chosenSize.value);
const ctaLabel = computed(() => {
  if (product.value?.kind === 'fabric') return 'Buy & ship to tailor';
  if (needsSize.value && !chosenSize.value) return 'Select a size';
  return `Buy now · ${formatNaira(total.value)}`;
});

// Sticky header fades transparent → white as carousel scrolls past.
const heroEl = ref<HTMLElement | null>(null);
const { progress, dark } = useHeroScrollProgress(heroEl);
const headerStyle = computed(() => ({
  backgroundColor: `rgba(255, 255, 255, ${progress.value})`,
  backdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  WebkitBackdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
  boxShadow: progress.value > 0.9 ? '0 1px 0 rgba(13,27,42,0.06)' : 'none',
}));

async function copyId() {
  if (!product.value) return;
  const ok = await copyToClipboard(product.value.fashionId);
  ui.toast(
    ok ? 'Fashion ID copied' : "Couldn't copy. Long-press the ID to copy manually.",
    ok ? 'success' : 'info',
  );
}
function inc() {
  quantity.value++;
}
function dec() {
  if (quantity.value > 1) quantity.value--;
}
const { busy: buying, buy: runCheckout } = useMarketCheckout();
const showAddressSheet = ref(false);

function variantPayload(): Record<string, unknown> | null {
  return chosenVariant.value || chosenSize.value
    ? {
        ...(chosenVariant.value ? { id: chosenVariant.value } : {}),
        ...(chosenSize.value ? { size: chosenSize.value } : {}),
      }
    : null;
}

function buy() {
  if (!product.value || !canBuy.value) return;
  if (product.value.kind === 'fabric') {
    showShipSheet.value = true;
    return;
  }
  // Ready-made / accessory: deliver to a saved/new address, then pay.
  showAddressSheet.value = true;
}

// Direct delivery: checkout to the chosen address and pay inline.
function buyToAddress(addressId: string) {
  const listingId = product.value?.id;
  if (!listingId) return;
  void runCheckout({
    items: [{ listingId, quantity: quantity.value, variant: variantPayload() }],
    addressId,
  });
}

function addToCart() {
  if (!product.value) return;
  // Hand the cart the SAME payload a direct buy sends. The store derives its
  // own dedupe key from it, so "same product, different size" still reads as
  // two lines without inventing a variant id for the server.
  cart.add(product.value, quantity.value, variantPayload());
  ui.toast(
    `Added ${quantity.value > 1 ? `${quantity.value} × ` : ''}${product.value.name} to cart`,
    'success',
  );
}

// Create the order (fabric shipped to the chosen tailor) and pay inline.
function confirmShip() {
  const listingId = product.value?.id;
  if (!listingId || !chosenTailorId.value) return;
  showShipSheet.value = false;
  void runCheckout({
    items: [{ listingId, quantity: quantity.value, variant: variantPayload() }],
    shipToProviderId: chosenTailorId.value,
  });
}
</script>

<template>
  <MarketProductDetailSkeleton v-if="loading" />

  <template v-else-if="product">
    <!-- Sticky header, back left, search + share right. Fades to solid white. -->
    <header
      class="sticky top-0 inset-x-0 z-30 px-5 pb-2 flex items-center justify-between gap-2 transition-colors duration-150"
      :class="dark ? 'text-cui-ink' : 'text-white'"
      :style="headerStyle"
    >
      <BackButton :tone="dark ? 'light' : 'chip'" fallback="/marketplace" />
      <div class="flex items-center gap-2">
        <RouterLink
          to="/search"
          :class="[
            'w-9 h-9 rounded-full grid place-items-center transition-colors',
            dark
              ? 'bg-cui-panel hover:bg-cui-line/60 text-cui-ink'
              : 'bg-white/85 backdrop-blur-md shadow-card hover:bg-white text-cui-ink',
          ]"
          aria-label="Search"
        >
          <IconSearch :size="16" />
        </RouterLink>
        <ShareDropdown :fashion-id="product.fashionId" :button-tone="dark ? 'plain' : 'chip'" />
      </div>
    </header>

    <!-- Carousel, extends UP behind the sticky header. -->
    <div
      ref="heroEl"
      :style="{
        marginTop: 'calc(-1 * (max(0.75rem, env(safe-area-inset-top)) + 3rem))',
      }"
    >
      <ProductCarousel
        :images="images"
        :swatch="product.swatch"
        :alt="product.name"
        ratio="square"
      />
    </div>

    <!-- Title first, then meta (Fashion ID + sold + kind chips), then price + seller. -->
    <section class="px-5 pt-5 pb-4 bg-white">
      <div class="flex flex-wrap items-center gap-1.5 mb-2">
        <span
          class="text-[10px] leading-4 font-medium tracking-wide uppercase bg-cui-ink text-white px-2 py-0.5 rounded-md"
        >
          {{ kindLabel }}
        </span>
        <span
          class="text-[10px] leading-4 font-medium tracking-wide uppercase bg-cui-panel text-cui-body px-2 py-0.5 rounded-md"
        >
          {{ product.category }}
        </span>
      </div>
      <h2 class="text-[15px] font-medium text-cui-ink leading-snug">
        {{ product.name }}
      </h2>
      <div class="mt-1.5 text-xs text-cui-mute flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex items-center gap-1 font-semibold text-cui-accent hover:text-cui-accent-deep tabular-nums"
          @click="copyId"
        >
          {{ product.fashionId }}
          <IconCopy :size="11" class="text-cui-accent" />
        </button>
        <span v-if="product.soldCount">
          ·
          <span class="font-bold text-cui-ink">{{ product.soldCount.toLocaleString() }}</span> sold
        </span>
      </div>
      <div class="mt-3 flex items-baseline gap-1.5">
        <span class="text-xl font-bold text-cui-ink tabular-nums">
          {{ formatNaira(product.price) }}
        </span>
        <span v-if="product.kind === 'fabric' && product.unit" class="text-xs text-cui-mute">
          per {{ product.unit }}
        </span>
      </div>
      <div class="mt-1 text-xs text-cui-mute">
        by
        <RouterLink
          v-if="product.sellerId"
          :to="`/sellers/${product.sellerId}`"
          class="font-bold text-cui-ink underline-offset-2 hover:underline"
          >{{ product.sellerName }}</RouterLink
        ><span v-else class="font-bold text-cui-ink">{{ product.sellerName }}</span
        ><template v-if="product.sellerLocation"> · {{ product.sellerLocation }}</template>
      </div>
    </section>

    <!-- Color / material variants -->
    <section v-if="product.variants?.length" class="px-5 py-3 border-t border-cui-line bg-white">
      <VariantPicker
        v-model="chosenVariant"
        :variants="product.variants"
        :label="product.kind === 'fabric' ? 'Colourway' : 'Colour'"
      />
    </section>

    <!-- Size (ready-made) -->
    <section v-if="needsSize" class="px-5 py-4 border-t border-cui-line bg-white">
      <div class="flex items-center justify-between mb-2.5">
        <span class="text-xs font-medium text-cui-body">
          Size <span class="text-cui-mute font-medium">· {{ chosenSize ?? 'Pick one' }}</span>
        </span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="s in product.sizes"
          :key="s"
          type="button"
          :class="[
            'min-w-[44px] px-3 py-2 rounded-btn text-sm font-bold border transition-colors tap-press',
            chosenSize === s
              ? 'bg-cui-accent text-white border-cui-accent'
              : 'bg-white text-cui-body border-cui-line hover:border-cui-accent',
          ]"
          @click="chosenSize = s"
        >
          {{ s }}
        </button>
      </div>
    </section>

    <!-- Quantity + total -->
    <section class="px-5 py-4 border-t border-cui-line bg-white">
      <div class="flex items-center justify-between mb-3">
        <div class="text-xs font-medium text-cui-body capitalize">
          Quantity ({{ quantityLabel }})
        </div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="w-9 h-9 rounded-full bg-cui-panel grid place-items-center"
            @click="dec"
          >
            <svg
              viewBox="0 0 24 24"
              class="w-3.5 h-3.5 stroke-cui-ink fill-none"
              stroke-width="2.5"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <span class="font-bold text-lg w-6 text-center tabular-nums">{{ quantity }}</span>
          <button
            type="button"
            class="w-9 h-9 rounded-full bg-cui-accent grid place-items-center"
            @click="inc"
          >
            <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 stroke-white fill-none" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
      </div>
      <div class="flex items-center justify-between p-4 bg-cui-panel rounded-card">
        <span class="text-xs font-medium text-cui-body">TOTAL</span>
        <span class="text-xl font-bold text-cui-ink tabular-nums">{{ formatNaira(total) }}</span>
      </div>
    </section>

    <!-- About -->
    <section class="px-5 py-5 border-t border-cui-line bg-white">
      <h3 class="text-xs font-medium text-cui-mute tracking-wide mb-2">ABOUT</h3>
      <p class="text-sm text-cui-body leading-relaxed">
        From <strong class="text-cui-ink">{{ product.sellerName }}</strong
        ><template v-if="product.sellerLocation"> in {{ product.sellerLocation }}</template
        >.
        <template v-if="product.kind === 'fabric'"
          >Ships within 2–3 days to your tailor or your address.</template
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

    <BottomActionBar>
      <div class="flex items-center gap-2.5 justify-center w-full">
        <button
          type="button"
          class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border-[1.5px] border-cui-line text-sm font-bold text-cui-ink transition-colors hover:border-cui-accent disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!canBuy"
          @click="addToCart"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
          </svg>
          Add to cart
        </button>
        <button
          type="button"
          class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border-[1.5px] border-cui-accent bg-cui-accent text-white text-sm font-bold transition-colors hover:bg-cui-accent-deep disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!canBuy"
          @click="buy"
        >
          {{ ctaLabel }}
        </button>
      </div>
    </BottomActionBar>

    <!-- Ship-to sheet (fabric only) -->
    <AppBottomSheet
      v-model="showShipSheet"
      title="Ship to tailor"
      sub="Pick which tailor should receive this fabric"
    >
      <div class="grid gap-2 max-h-[300px] overflow-y-auto pr-1">
        <button
          v-for="f in tailors.slice(0, 5)"
          :key="f.id"
          type="button"
          :class="[
            'flex items-center gap-3 p-3 rounded-card border transition-colors text-left',
            chosenTailorId === f.id
              ? 'border-cui-accent bg-cui-accent/5'
              : 'border-cui-line hover:border-cui-accent',
          ]"
          @click="chosenTailorId = f.id"
        >
          <AppAvatar :src="f.avatarUrl" :name="f.name" size="sm" tone="warm" />
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate">{{ f.name }}</div>
            <div class="text-xs text-cui-mute truncate">{{ f.location }}</div>
          </div>
        </button>
      </div>
      <AppButton
        variant="primary"
        class="mt-4"
        :disabled="!chosenTailorId || buying"
        @click="confirmShip"
      >
        {{ buying ? 'Processing…' : `Pay & ship (${formatNaira(total)})` }}
      </AppButton>
    </AppBottomSheet>

    <!-- Direct-delivery address picker (ready-made / accessory). -->
    <AddressSelectSheet v-model="showAddressSheet" @select="buyToAddress" />
  </template>

  <NotFoundState
    v-else
    icon="market"
    title="Product not found"
    body="This item may be sold out, removed, or the link is out of date."
    :primary="{ label: 'Back to marketplace', to: '/marketplace' }"
  />
</template>

<script setup lang="ts">
// Reusable marketplace product card. Renders a square image then a tight
// text column underneath: sold | ★ rating, then a price row where the
// discount (if any) sits in a soft-indigo pill next to the price, ellipsed
// to the card width. Structure mirrors the AliExpress card the user pinned.
//
// Sold count and rating both hide when their field is missing so a sparse
// product doesn't carry an empty placeholder line. The discount itself is
// derived deterministically from the product id (~30% of cards) and never
// renders as a separate badge on the image, the price-side pill is the
// single home for it.
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { marketImageFor } from '@/utils/images';
import { formatNaira, formatNairaParts } from '@/utils/format';
import { discountFor, urgencyFor, discountedPrice } from '@/utils/product-cues';
import RatingStars from '@/components/product/RatingStars.vue';
import type { MarketProduct } from '@/types/domain';

interface Props {
  product: MarketProduct;
  /** Override the default tap target. Defaults to `/marketplace/:id`. */
  to?: string;
}
const props = defineProps<Props>();

const router = useRouter();
const discount = computed(() => discountFor(props.product.id));
const urgency = computed(() => urgencyFor(props.product.id));
const finalPrice = computed(() => discountedPrice(props.product.price, discount.value));
const priceParts = computed(() => formatNairaParts(finalPrice.value));
const savings = computed(() => (discount.value ? props.product.price - finalPrice.value : 0));

function open() {
  void router.push(props.to ?? `/marketplace/${props.product.id}`);
}
</script>

<template>
  <article class="cursor-pointer break-inside-avoid feed-item" @click="open">
    <!-- Clean image, no overlays. Discount lives on the price row only. -->
    <div class="aspect-square rounded-[6px] bg-cui-panel overflow-hidden">
      <img
        :src="marketImageFor(product)"
        :alt="product.name"
        loading="lazy"
        class="w-full h-full object-cover"
      />
    </div>

    <!-- Text column. Tight (0–2px) gaps so the strip reads as a single
         compact block. Hierarchy: title → sold + rating → urgency → price.
         Sold + rating only render when their field exists; the row is
         skipped entirely when both are missing. -->
    <div class="px-0.5 pt-1">
      <div class="text-sm text-cui-ink leading-snug truncate" :title="product.name">
        {{ product.name }}
      </div>

      <!-- Social-proof row. Rating is the anchor: no rating → no row, even
           if sold count exists (a sold-only number with no quality signal
           reads as desperate rather than reassuring). When a rating exists
           the seller may still hide the row via showSocialProof; the two
           fields are tied under a single toggle. -->
      <div
        v-if="product.rating && product.showSocialProof !== false"
        class="text-xs font-normal text-cui-mute flex items-center gap-1.5 leading-tight"
      >
        <span v-if="product.soldCount" class="tabular-nums">{{ product.soldCount }} sold</span>
        <span v-if="product.soldCount" class="opacity-50">|</span>
        <RatingStars :value="product.rating" :count="product.reviewCount" size="sm" />
      </div>

      <div v-if="urgency" class="text-xs font-medium text-cui-warn leading-tight">
        {{ urgency }}
      </div>

      <!-- Price row. The currency symbol renders smaller than the numeric
           amount so the digits carry the visual weight. Inner span uses
           items-baseline to keep symbol + amount sitting on the same
           character baseline; the outer row uses items-center so the
           discount pill stays vertically centred against the full
           20px-tall numeric. -->
      <div class="flex items-center gap-1.5 mt-0.5 min-w-0">
        <span class="inline-flex items-baseline gap-[2px] shrink-0">
          <span class="text-[13px] font-bold text-cui-ink leading-none">{{
            priceParts.symbol
          }}</span>
          <span class="text-[20px] font-bold text-cui-ink tabular-nums leading-none">
            {{ priceParts.amount }}
          </span>
        </span>
        <span
          v-if="discount"
          class="text-xs font-normal leading-none bg-cui-accent/10 text-cui-accent-deep px-2.5 py-1 rounded-full tabular-nums truncate min-w-0"
          :title="`Discount: ${formatNaira(savings)}`"
        >
          Disc.: {{ formatNaira(savings) }}
        </span>
      </div>
    </div>
  </article>
</template>

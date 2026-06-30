<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { useWatcher, useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import ShareDropdown from '@/components/product/ShareDropdown.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import { fabricsApi } from '@/services/api/fabrics';
import { tailorsApi } from '@/services/api/tailors';
import { useMarketCheckout } from '@/composables/useMarketCheckout';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import { copyToClipboard } from '@/utils/clipboard';
import { useHeroScrollProgress } from '@/composables/useHeroScrollProgress';

const route = useRoute();

const id = computed(() => route.params.id as string);

// Detail by route param — re-request when the id changes (param-to-param nav).
// `detail()` throws RequestException(404) on a miss; the template's v-else
// branch surfaces "not found" once loading settles and `fabric` is still null.
const { data: fabric, loading } = useWatcher(() => fabricsApi.detail(id.value), [id], {
  immediate: true,
});

// Tailor list for the ship-to sheet — independent of the route id.
// Now returns Paginated<Tailor>; bounded, so Pattern S (perPage + unwrap).
const { data: res } = useRequest(() => tailorsApi.list({ perPage: 50 }), {
  immediate: true,
});
const tailors = computed(() => res.value?.data ?? []);

const quantity = ref(1);
const showShipSheet = ref(false);
const chosenTailorId = ref<string | null>(null);

// Sticky header fades transparent → solid white as the user scrolls past
// the image hero. Mirrors HeroShell's behaviour for navy-gradient pages.
const heroEl = ref<HTMLElement | null>(null);
const { progress, dark } = useHeroScrollProgress(heroEl);
const headerStyle = computed(() => ({
  backgroundColor: `rgba(255, 255, 255, ${progress.value})`,
  backdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  WebkitBackdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
  boxShadow: progress.value > 0.9 ? '0 1px 0 rgba(13,27,42,0.06)' : 'none',
}));

const total = computed(() => (fabric.value ? fabric.value.pricePerUnit * quantity.value : 0));

async function copyId() {
  if (!fabric.value) return;
  const ok = await copyToClipboard(fabric.value.fashionId);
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
const ui = useUiStore();
const { busy: buying, buy } = useMarketCheckout();

function openShipSheet() {
  showShipSheet.value = true;
}
// Create the order (fabric shipped to the chosen tailor) and pay inline.
function confirmShip() {
  const listingId = fabric.value?.listingId;
  if (!listingId) {
    ui.toast('This fabric is not available for purchase', 'error');
    return;
  }
  if (!chosenTailorId.value) {
    return;
  }
  showShipSheet.value = false;
  void buy({
    items: [{ listingId, quantity: quantity.value }],
    shipToProviderId: chosenTailorId.value,
  });
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="fabric">
    <!-- Sticky header, back left, search + share right. Fades to solid white. -->
    <header
      class="sticky top-0 z-40 px-5 pb-3 flex items-center justify-between gap-2 transition-colors duration-150"
      :class="dark ? 'text-navy-1' : 'text-white'"
      :style="headerStyle"
    >
      <BackButton fallback="/marketplace" :tone="dark ? 'light' : 'chip'" />
      <div class="flex items-center gap-2">
        <RouterLink
          to="/search"
          :class="[
            'w-9 h-9 rounded-full grid place-items-center transition-colors',
            dark
              ? 'bg-warm hover:bg-gold-light text-navy-1'
              : 'bg-white/85 backdrop-blur-md shadow-card hover:bg-white text-navy-1',
          ]"
          aria-label="Search"
        >
          <IconSearch :size="16" />
        </RouterLink>
        <ShareDropdown :fashion-id="fabric.fashionId" :button-tone="dark ? 'plain' : 'chip'" />
      </div>
    </header>

    <!-- Hero image, extends UP behind the sticky header. -->
    <section
      ref="heroEl"
      class="relative h-[45vh] min-h-[320px] overflow-hidden bg-warm"
      :style="{
        marginTop: 'calc(-1 * (max(0.75rem, env(safe-area-inset-top)) + 3rem))',
      }"
    >
      <img
        :src="squareImage(`fabric-${fabric.id}`)"
        :alt="fabric.name"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div
        class="absolute inset-0 mix-blend-multiply opacity-55"
        :style="{ background: fabric.swatch }"
      />
      <div
        class="absolute inset-x-0 bottom-0 px-5 pb-5 text-white z-10 bg-gradient-to-b from-transparent to-navy-1/80"
      >
        <div
          class="inline-block text-[9px] font-bold tracking-wider bg-white/20 backdrop-blur px-2 py-0.5 rounded-md uppercase"
        >
          {{ fabric.category }}
        </div>
        <h1 class="text-[15px] font-medium leading-snug mt-2">{{ fabric.name }}</h1>
        <div class="text-xs text-white/70 mt-1">
          by {{ fabric.sellerName }} · {{ fabric.sellerLocation }}
        </div>
      </div>
    </section>

    <!-- Fashion ID -->
    <section class="px-5 py-4 flex items-center justify-between border-b border-line bg-white">
      <div>
        <div class="text-[10px] font-bold text-ink-3 tracking-wider">FASHION ID</div>
        <div class="text-sm font-bold text-navy-1 mt-0.5">{{ fabric.fashionId }}</div>
      </div>
      <button
        type="button"
        class="text-xs font-bold text-navy-4 hover:text-navy-1 flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-warm transition-colors"
        @click="copyId"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-3.5 h-3.5 stroke-navy-4 fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
        Copy
      </button>
    </section>

    <!-- Quantity + total -->
    <section class="px-5 py-5 bg-white">
      <div class="flex items-center justify-between mb-3">
        <div class="text-xs font-bold text-ink-2">Quantity ({{ fabric.unit }})</div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="w-8 h-8 rounded-full bg-warm grid place-items-center"
            @click="dec"
          >
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-navy-1 fill-none" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <span class="font-bold text-lg w-6 text-center">{{ quantity }}</span>
          <button
            type="button"
            class="w-8 h-8 rounded-full bg-navy-1 grid place-items-center"
            @click="inc"
          >
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-white fill-none" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
      </div>
      <div class="flex items-center justify-between p-4 bg-warm rounded-card">
        <span class="text-xs font-bold text-ink-2">TOTAL</span>
        <span class="text-xl font-bold text-navy-1 tabular-nums">{{ formatNaira(total) }}</span>
      </div>
    </section>

    <!-- About -->
    <section class="px-5 pb-4 bg-white">
      <h2 class="text-xs font-bold text-ink-3 tracking-wider mb-2">ABOUT THIS FABRIC</h2>
      <p class="text-sm text-ink-2 leading-relaxed">
        Sourced from <strong class="text-ink-1">{{ fabric.sellerName }}</strong> in
        {{ fabric.sellerLocation }}. Ships within 2–3 days to your tailor or your address.
      </p>
    </section>

    <BottomActionBar label="Buy & ship to tailor" variant="primary" @click="openShipSheet" />

    <!-- Ship-to sheet -->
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
            'flex items-center gap-3 p-3 rounded-card border-[1.5px] transition-colors text-left',
            chosenTailorId === f.id
              ? 'border-navy-1 bg-navy-1/[0.03]'
              : 'border-line hover:border-gold',
          ]"
          @click="chosenTailorId = f.id"
        >
          <AppAvatar :src="f.avatarUrl" :name="f.name" size="sm" tone="warm" />
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-ink-1 truncate">{{ f.name }}</div>
            <div class="text-[11px] text-ink-3 truncate">{{ f.location }}</div>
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
  </template>

  <NotFoundState
    v-else
    icon="market"
    title="Fabric not found"
    body="This fabric may have been delisted, or the link is out of date."
    :primary="{ label: 'Back to marketplace', to: '/marketplace' }"
  />
</template>

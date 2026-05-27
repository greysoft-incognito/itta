<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import { fabricsApi } from '@/services/api/fabrics';
import { fashionersApi } from '@/services/api/fashioners';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import type { Fabric, Fashioner } from '@/types/domain';

const route = useRoute();
const router = useRouter();

const fabric = ref<Fabric | null>(null);
const loading = ref(true);
const quantity = ref(1);
const showShipSheet = ref(false);
const fashioners = ref<Fashioner[]>([]);
const chosenFashionerId = ref<string | null>(null);

onMounted(async () => {
  loading.value = true;
  fabric.value = await fabricsApi.detail(route.params.id as string);
  fashioners.value = await fashionersApi.list();
  loading.value = false;
});

const total = computed(() => (fabric.value ? fabric.value.pricePerUnit * quantity.value : 0));

function copyId() {
  if (!fabric.value) return;
  void navigator.clipboard?.writeText(fabric.value.fashionId);
}
function inc() {
  quantity.value++;
}
function dec() {
  if (quantity.value > 1) quantity.value--;
}
function openShipSheet() {
  showShipSheet.value = true;
}
function confirmShip() {
  showShipSheet.value = false;
  void router.push('/sewee/orders');
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="fabric">
    <!-- Hero image -->
    <section class="relative h-[45vh] min-h-[320px] overflow-hidden bg-warm">
      <img
        :src="squareImage(`fabric-${fabric.id}`)"
        :alt="fabric.name"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div class="absolute inset-0 mix-blend-multiply opacity-55" :style="{ background: fabric.swatch }" />
      <div class="absolute inset-x-0 top-0 z-10 px-5 pt-3.5 flex items-center justify-between">
        <BackButton fallback="/marketplace" tone="dark" />
      </div>
      <div
        class="absolute inset-x-0 bottom-0 px-5 pb-5 text-white z-10"
        style="background: linear-gradient(transparent, rgba(13,27,42,0.8))"
      >
        <div class="inline-block text-[9px] font-extrabold tracking-wider bg-white/20 backdrop-blur px-2 py-0.5 rounded-md uppercase">
          {{ fabric.category }}
        </div>
        <h1 class="font-display text-3xl font-extrabold mt-2">{{ fabric.name }}</h1>
        <div class="text-xs text-white/70 mt-1">by {{ fabric.sellerName }} · {{ fabric.sellerLocation }}</div>
      </div>
    </section>

    <!-- Fashion ID -->
    <section class="px-5 py-4 flex items-center justify-between border-b border-line">
      <div>
        <div class="text-[10px] font-bold text-ink-3 tracking-wider">FASHION ID</div>
        <div class="text-sm font-extrabold text-navy-1 mt-0.5">{{ fabric.fashionId }}</div>
      </div>
      <button
        type="button"
        class="text-xs font-bold text-navy-4 hover:text-navy-1 flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-warm transition-colors"
        @click="copyId"
      >
        <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 stroke-navy-4 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
        Copy
      </button>
    </section>

    <!-- Quantity + total -->
    <section class="px-5 py-5">
      <div class="flex items-center justify-between mb-3">
        <div class="text-xs font-bold text-ink-2">Quantity ({{ fabric.unit }})</div>
        <div class="flex items-center gap-3">
          <button type="button" class="w-8 h-8 rounded-full bg-warm grid place-items-center" @click="dec">
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-navy-1 fill-none" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <span class="font-extrabold text-lg w-6 text-center">{{ quantity }}</span>
          <button type="button" class="w-8 h-8 rounded-full bg-navy-1 grid place-items-center" @click="inc">
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-white fill-none" stroke-width="2.5">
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
    <section class="px-5 pb-4">
      <h2 class="text-xs font-bold text-ink-3 tracking-wider mb-2">ABOUT THIS FABRIC</h2>
      <p class="text-sm text-ink-2 leading-relaxed">
        Sourced from <strong class="text-ink-1">{{ fabric.sellerName }}</strong>
        in {{ fabric.sellerLocation }}. Ships within 2–3 days to your fashioner or your address.
      </p>
    </section>

    <!-- Sticky CTA -->
    <div class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent">
      <AppButton variant="primary" @click="openShipSheet">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-white fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="1" y="3" width="15" height="13" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
        Buy &amp; ship to fashioner
      </AppButton>
    </div>

    <!-- Ship-to sheet -->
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
            chosenFashionerId === f.id
              ? 'border-navy-1 bg-navy-1/[0.03]'
              : 'border-line hover:border-gold',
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

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Fabric not found.</main>
</template>

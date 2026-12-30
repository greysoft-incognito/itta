<script setup lang="ts">
// Seller listings dashboard. Tab by category (All / Ready-made / Accessory).
// "+ New listing" button in the header.
defineOptions({ name: 'SellerListingsPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { sellerProductsApi } from '@/services/api/sellers';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { marketImageFor } from '@/utils/images';
import type { MarketProduct } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const router = useRouter();
const ui = useUiStore();

const tab = ref<'all' | 'ready-made' | 'accessory'>('all');

const {
  data: productsRes,
  send: refresh,
  loading,
} = useRequest(() => sellerProductsApi.list({ perPage: 50 }), { immediate: true });
const products = computed<MarketProduct[]>(() => productsRes.value?.data ?? []);

const filtered = computed(() =>
  tab.value === 'all' ? products.value : products.value.filter((p) => p.kind === tab.value),
);

const counts = computed(() => ({
  all: products.value.length,
  'ready-made': products.value.filter((p) => p.kind === 'ready-made').length,
  accessory: products.value.filter((p) => p.kind === 'accessory').length,
}));

const { send: doDelist } = useRequest((id: string) => sellerProductsApi.delist(id), {
  immediate: false,
});

// Delisting goes through the in-app ConfirmSheet like every other
// destructive action in the app; the native confirm() this replaced is
// blocked or styled inconsistently on mobile browsers.
const pendingDelist = ref<{ id: string; name: string } | null>(null);
const delisting = ref(false);

function askDelist(id: string, name: string) {
  pendingDelist.value = { id, name };
}

function editProduct(id: string) {
  void router.push(`/seller/products/${id}/edit`);
}

async function confirmDelist() {
  const p = pendingDelist.value;
  if (!p || delisting.value) return;
  delisting.value = true;
  try {
    await runDelist(p.id);
  } finally {
    delisting.value = false;
    pendingDelist.value = null;
  }
}

async function runDelist(id: string) {
  try {
    await doDelist(id);
    ui.toast('Product delisted', 'info');
    await refresh();
  } catch (err) {
    toastUserError(ui, err, 'Could not delist');
  }
}

function openCreate() {
  void router.push('/seller/products/new');
}

usePageRefresh(() => refresh());
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <span class="w-9 h-9" />
    <h1 class="text-base font-bold text-ink-1">My listings</h1>
    <button
      type="button"
      class="itta-top-bar-btn bg-navy-1 text-white"
      aria-label="New listing"
      @click="openCreate"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-white fill-none"
        stroke-width="2.5"
        stroke-linecap="round"
      >
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </svg>
    </button>
  </section>

  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'all', label: 'All', badge: counts.all },
      { key: 'ready-made', label: 'Ready-made', badge: counts['ready-made'] },
      { key: 'accessory', label: 'Accessories', badge: counts.accessory },
    ]"
  />

  <section v-if="loading && !products.length" class="py-2 bg-white">
    <div
      v-for="i in 3"
      :key="`sk-${i}`"
      class="bg-white border-b border-line/50 px-5 py-3.5 flex items-center gap-3"
    >
      <AppSkeleton w="w-14" h="h-14" rounded="md" />
      <div class="flex-1">
        <AppSkeleton w="w-2/3" h="h-3.5" />
        <AppSkeleton w="w-1/3" h="h-3" class="mt-1.5" />
      </div>
      <AppSkeleton w="w-12" h="h-4" />
    </div>
  </section>

  <AppEmptyState
    v-else-if="!filtered.length"
    icon="orders"
    title="No products in this view"
    body="Tap the + button up top to start listing your first item."
  />

  <section v-else class="py-2 bg-white">
    <article
      v-for="p in filtered"
      :key="p.id"
      class="bg-white border-b border-line/50 px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-14 h-14 rounded-[12px] overflow-hidden bg-warm flex-shrink-0">
        <img
          :src="marketImageFor(p)"
          :alt="p.name"
          loading="lazy"
          class="w-full h-full object-cover"
        />
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <span class="text-sm font-bold text-ink-1 truncate">{{ p.name }}</span>
          <span
            class="text-[8.5px] font-bold bg-warm text-ink-2 px-1.5 py-0.5 rounded-md tracking-wider uppercase"
          >
            {{ p.kind === 'ready-made' ? 'Ready' : p.kind }}
          </span>
        </div>
        <div class="text-[11px] text-ink-3 mt-0.5">
          {{ p.category }} · {{ p.fashionId }} · {{ p.soldCount ?? 0 }} sold
        </div>
        <div class="text-sm font-bold text-navy-1 font-display mt-0.5 tabular-nums">
          {{ formatNaira(p.price)
          }}<span v-if="p.unit" class="text-[10px] text-ink-3 font-normal">/{{ p.unit }}</span>
        </div>
      </div>
      <div class="flex flex-col items-end gap-1.5 flex-shrink-0">
        <button
          type="button"
          class="text-[11px] font-bold text-navy-1 hover:underline"
          @click="editProduct(p.id)"
        >
          Edit
        </button>
        <button
          type="button"
          class="text-[11px] font-bold text-coral hover:underline"
          @click="askDelist(p.id, p.name)"
        >
          Delist
        </button>
      </div>
    </article>
  </section>

  <ConfirmSheet
    :model-value="pendingDelist !== null"
    title="Delist this product?"
    :body="`Buyers won't see ${pendingDelist?.name ?? 'it'} in the marketplace any more. You can relist it later.`"
    confirm-label="Delist"
    variant="danger"
    :loading="delisting"
    @update:model-value="pendingDelist = null"
    @confirm="confirmDelist"
    @cancel="pendingDelist = null"
  />
</template>

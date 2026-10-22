<script setup lang="ts">
// Browse sellers. The counterpart to /tailors, which sellers never had —
// `sellersApi.list` was written and never called.
defineOptions({ name: 'SellersListPage' });
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { sellersApi } from '@/services/api/sellers';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';
import type { Seller } from '@/types/domain';

const ui = useUiStore();

const sellers = ref<Seller[]>([]);
const loading = ref(true);
const unavailable = ref(false);
const search = ref('');

async function load(): Promise<void> {
  loading.value = true;
  try {
    sellers.value = (
      await sellersApi.list({ perPage: 50, search: search.value || undefined })
    ).data;
    unavailable.value = false;
  } catch (err) {
    if (isServerGap(err)) {
      unavailable.value = true;
      return;
    }
    toastUserError(ui, err, "Couldn't load sellers.", 'sellers:list');
  } finally {
    loading.value = false;
  }
}
void load();

const hasResults = computed(() => sellers.value.length > 0);
</script>

<template>
  <TopBar title="Sellers" back-fallback="/marketplace" />

  <section class="px-5 py-3 bg-white border-b border-cui-line">
    <input
      v-model="search"
      type="search"
      placeholder="Search sellers"
      class="w-full h-11 px-4 bg-cui-panel border border-cui-line rounded-btn text-sm text-cui-ink focus:border-cui-accent focus:outline-none"
      @keyup.enter="load"
    />
  </section>

  <AppEmptyState
    v-if="unavailable"
    icon="search"
    title="Sellers aren't available right now"
    body="We couldn't reach the seller directory. Try again in a moment."
  />

  <section v-else-if="loading" class="px-5 py-4 grid gap-3">
    <AppSkeleton v-for="i in 5" :key="i" class="h-20 rounded-card" />
  </section>

  <AppEmptyState
    v-else-if="!hasResults"
    icon="search"
    title="No sellers found"
    body="Try a different search, or browse the marketplace directly."
  />

  <section v-else class="bg-white">
    <RouterLink
      v-for="s in sellers"
      :key="s.id"
      :to="`/sellers/${s.id}`"
      class="flex items-center gap-3 px-5 py-3.5 border-b border-cui-line"
    >
      <AppAvatar :name="s.businessName || s.name" :src="s.avatarUrl" size="md" />
      <div class="min-w-0 flex-1">
        <div class="text-sm font-bold text-cui-ink truncate">
          {{ s.businessName || s.name }}
        </div>
        <div class="text-xs text-cui-mute truncate">
          <span v-if="s.location">{{ s.location }}</span>
          <span v-if="s.categories?.length"> · {{ s.categories.slice(0, 2).join(', ') }}</span>
        </div>
      </div>
      <div class="text-right shrink-0">
        <div class="text-xs font-bold text-cui-ink tabular-nums">
          {{ s.rating ? s.rating.toFixed(1) : '—' }}
        </div>
        <div class="text-[11px] text-cui-mute tabular-nums">{{ s.reviewCount ?? 0 }} reviews</div>
      </div>
    </RouterLink>
  </section>
</template>

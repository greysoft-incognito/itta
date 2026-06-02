<script setup lang="ts">
// /rewards/store — coin sink. Browse boosts / cosmetics / utility / sub-discount,
// tap to spend coins via the SpendModal confirmation sheet.
import { computed, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import SpendModal from '@/components/gamification/SpendModal.vue';
import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { STORE_CATALOG, CATEGORY_LABELS, type StoreItem, type StoreCategory } from '@/data/store-catalog';

const game = useGamificationStore();
const auth = useAuthStore();
const ui = useUiStore();

const visibleItems = computed(() =>
  STORE_CATALOG.filter((it) => !it.role || it.role === auth.role),
);
const grouped = computed(() => {
  const map = new Map<StoreCategory, StoreItem[]>();
  for (const it of visibleItems.value) {
    if (!map.has(it.category)) map.set(it.category, []);
    map.get(it.category)!.push(it);
  }
  return Array.from(map.entries());
});

const selected = ref<StoreItem | null>(null);
const showSpend = ref(false);

function pick(item: StoreItem) {
  if (item.available === false) return;
  selected.value = item;
  showSpend.value = true;
}

function onConfirm(item: StoreItem) {
  const ok = game.spend(item.id, item.price);
  showSpend.value = false;
  if (!ok) {
    ui.toast('Not enough coins', 'error');
    return;
  }
  // Grant the appropriate inventory effect.
  if (item.category === 'cosmetic') {
    game.grantCosmetic(item.id, true);
    ui.toast(`Equipped: ${item.name}`, 'coin');
  } else if (item.id === 'util:freeze') {
    game.addStreakFreeze(1);
    ui.toast('+1 streak freeze', 'coin');
  } else if (item.category === 'boost') {
    game.activateBoost(
      item.id === 'boost:sew-post' ? 'sew-post' : 'fashioner-listing',
      'pending', // user picks target from the relevant detail page later
      24,
    );
    ui.toast(`${item.name} — apply it from a post or listing`, 'coin');
  } else {
    ui.toast(`${item.name} unlocked`, 'coin');
  }
}

function isOwned(item: StoreItem): boolean {
  return game.profile?.inventory.ownedCosmetics.includes(item.id) ?? false;
}
</script>

<template>
  <TopBar title="Coin store" back-fallback="/rewards">
    <template #action>
      <CoinChip size="sm" tone="light" />
    </template>
  </TopBar>

  <section class="px-5 pt-2 pb-8">
    <p class="text-[12px] text-ink-3 leading-snug mb-4">
      Spend coins on boosts, cosmetics, and utility unlocks. Earnings stay non-refundable —
      no real-money equivalents until subscriptions land.
    </p>

    <template v-for="[cat, items] in grouped" :key="cat">
      <div class="text-[10px] font-bold text-ink-3 tracking-wider mt-5 mb-2">
        {{ CATEGORY_LABELS[cat].toUpperCase() }}
      </div>
      <div class="grid gap-2">
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          :disabled="item.available === false"
          :class="[
            'w-full text-left bg-white border border-line rounded-card px-4 py-3 flex items-center gap-3 transition-colors',
            item.available === false
              ? 'opacity-60 cursor-not-allowed'
              : 'hover:border-gold cursor-pointer',
          ]"
          @click="pick(item)"
        >
          <span class="w-10 h-10 rounded-[14px] bg-warm grid place-items-center flex-shrink-0 text-xl">
            {{ item.emoji }}
          </span>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-sm font-bold text-ink-1 truncate">{{ item.name }}</span>
              <span
                v-if="item.available === false"
                class="text-[8.5px] font-extrabold bg-warm text-ink-3 px-1.5 py-0.5 rounded-md tracking-wider"
              >COMING SOON</span>
              <span
                v-else-if="isOwned(item)"
                class="text-[8.5px] font-extrabold bg-teal-light text-teal px-1.5 py-0.5 rounded-md tracking-wider"
              >OWNED</span>
            </div>
            <div class="text-[11px] text-ink-3 mt-0.5 leading-snug">{{ item.description }}</div>
          </div>
          <div class="text-right flex-shrink-0">
            <div class="text-sm font-extrabold text-gold-dark font-display tabular-nums">
              {{ item.price }}
            </div>
            <div class="text-[9px] font-bold text-ink-3">coins</div>
          </div>
        </button>
      </div>
    </template>
  </section>

  <SpendModal
    v-model="showSpend"
    :item="selected"
    @confirm="onConfirm"
  />
</template>

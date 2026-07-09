<script setup lang="ts">
// /rewards/store, coin sink. Browse boosts / cosmetics / utility / sub-discount,
// tap to spend coins via the SpendModal confirmation sheet.
import { computed, onMounted, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import SpendModal from '@/components/gamification/SpendModal.vue';
import Icon from '@/components/icons/Icon.vue';
import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { CATEGORY_LABELS, type StoreItem, type StoreCategory } from '@/data/store-catalog';

const game = useGamificationStore();
const auth = useAuthStore();
const ui = useUiStore();

// Catalog is server-owned (gamification config); load profile + config on mount.
onMounted(() => {
  if (auth.user && auth.role) game.ensure(auth.user.id, auth.role);
});

const visibleItems = computed(() =>
  (game.config?.store ?? []).filter((it) => !it.role || it.role === auth.role),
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

async function onConfirm(item: StoreItem) {
  // The server validates coins, applies the purchase effect (cosmetic / boost /
  // streak freeze) and returns the updated profile + inventory. Failure kind
  // matters: "not enough coins" is only true on a 422 — anything else is a
  // server hiccup and saying "not enough coins" would gaslight the user.
  const result = await game.spend(item.id);
  showSpend.value = false;
  if (result === 'insufficient') {
    ui.toast('Not enough coins', 'error');
    return;
  }
  if (result === 'failed') {
    ui.toast("Purchase didn't go through — you weren't charged. Try again.", 'error');
    return;
  }
  if (item.category === 'cosmetic') {
    ui.toast(`Equipped: ${item.name}`, 'coin');
  } else if (item.id === 'util:freeze') {
    ui.toast('+1 streak freeze', 'coin');
  } else if (item.category === 'boost') {
    ui.toast(`${item.name}, apply it from a post or listing`, 'coin');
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

  <section class="px-5 pt-2 pb-8 bg-white">
    <p class="text-xs text-cui-mute leading-snug mb-4">
      Spend coins on boosts, cosmetics, and utility unlocks. Earnings stay non-refundable , no
      real-money equivalents until subscriptions land.
    </p>

    <template v-for="[cat, items] in grouped" :key="cat">
      <div class="text-xs font-medium text-cui-mute tracking-wide mt-5 mb-2">
        {{ CATEGORY_LABELS[cat].toUpperCase() }}
      </div>
      <div class="grid gap-2">
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          :disabled="item.available === false"
          :class="[
            'w-full text-left bg-white border border-cui-line rounded-card px-4 py-3 flex items-center gap-3 transition-colors',
            item.available === false
              ? 'opacity-60 cursor-not-allowed'
              : 'hover:border-cui-accent cursor-pointer',
          ]"
          @click="pick(item)"
        >
          <span
            class="w-10 h-10 rounded-[14px] bg-cui-accent/10 grid place-items-center flex-shrink-0 text-cui-accent"
          >
            <Icon :name="item.icon" :size="20" />
          </span>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-sm font-bold text-cui-ink truncate">{{ item.name }}</span>
              <span
                v-if="item.available === false"
                class="text-[10px] leading-4 font-medium bg-cui-panel text-cui-mute px-1.5 py-0.5 rounded-md tracking-wide"
                >COMING SOON</span
              >
              <span
                v-else-if="isOwned(item)"
                class="text-[10px] leading-4 font-medium bg-cui-ok/10 text-cui-ok px-1.5 py-0.5 rounded-md tracking-wide"
                >OWNED</span
              >
            </div>
            <div class="text-xs text-cui-mute mt-0.5 leading-snug">{{ item.description }}</div>
          </div>
          <div class="text-right flex-shrink-0">
            <div class="text-sm font-bold text-cui-accent-deep font-display tabular-nums">
              {{ item.price }}
            </div>
            <div class="text-[10px] leading-4 font-medium text-cui-mute">coins</div>
          </div>
        </button>
      </div>
    </template>
  </section>

  <SpendModal v-model="showSpend" :item="selected" @confirm="onConfirm" />
</template>

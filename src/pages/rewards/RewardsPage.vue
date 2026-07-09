<script setup lang="ts">
// Rewards center — redesigned from scratch (2026-07-09).
//
// Structure: white cards on the grey backdrop, no hero gradient:
//   1. Tier card     — medallion + tier name + XP meter to the next tier
//   2. Stat tiles    — Coins · Streak · To claim (3-up)
//   3. Quick actions — Coin store / Invite friends list-rows
//   4. Quests        — Daily | Weekly | Milestones segmented control over
//                      one list; each row: progress ring · title · rewards
//                      · state (Claim / count / claimed check)
//
// All behaviour is unchanged: same store data, same claim() side-effects
// (coin burst + toast), same routes out to /rewards/store and
// /rewards/invite. Lives under SharedLayout so both roles see their own
// ladder.
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import CoinGlyph from '@/components/gamification/CoinGlyph.vue';
import TierBadge from '@/components/gamification/TierBadge.vue';
import Icon from '@/components/icons/Icon.vue';
import { useCountUp } from '@/composables/useCountUp';
import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import type { QuestCadence } from '@/types/domain';

const game = useGamificationStore();
const auth = useAuthStore();
const ui = useUiStore();

async function claim(questId: string) {
  const before = game.coins;
  const claimed = await game.claim(questId);
  if (!claimed) {
    // A silent claim tap reads as a broken button — say what happened.
    ui.toast("Couldn't claim right now — try again in a moment.", 'error');
    return;
  }
  const earned = game.coins - before;
  if (earned > 0) {
    ui.coinBurst(earned, 'claim');
    ui.toast(`+${earned} coins claimed`, 'coin');
  }
}

onMounted(() => {
  if (auth.user && auth.role) game.ensure(auth.user.id, auth.role);
});

// ── Quest tabs ───────────────────────────────────────────────────────────
const questTab = ref<QuestCadence>('daily');
const TABS: { key: QuestCadence; label: string; sub: string }[] = [
  { key: 'daily', label: 'Daily', sub: 'Resets at midnight' },
  { key: 'weekly', label: 'Weekly', sub: 'Resets every Monday' },
  { key: 'milestone', label: 'Milestones', sub: 'Permanent achievements' },
];
const questsByTab = computed(() => game.allQuests.filter((q) => q.def.cadence === questTab.value));
const activeTabMeta = computed(() => TABS.find((t) => t.key === questTab.value)!);
const claimableIn = (cadence: QuestCadence) =>
  game.allQuests.filter((q) => q.def.cadence === cadence && q.claimable).length;

function pct(count: number, target: number) {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((count / target) * 100));
}

// Progress-ring geometry (r=13 → circumference ≈ 81.7).
const RING_C = 2 * Math.PI * 13;
function ringOffset(count: number, target: number) {
  return RING_C * (1 - pct(count, target) / 100);
}

// ── Header numbers (tweened) ─────────────────────────────────────────────
const coinsDisplay = useCountUp(() => game.coins ?? 0, 700);
const streakDisplay = useCountUp(() => game.profile?.streak.current ?? 0, 500);
const claimableDisplay = useCountUp(() => game.claimableCount ?? 0, 400);

const xp = computed(() => game.xp ?? 0);
const nextTier = computed(() => game.tierProgressInfo?.next ?? null);
const xpPct = computed(() => game.tierProgressInfo?.xpPct ?? 0);

function homePath(): string {
  return auth.role === 'tailor' ? '/tailor' : '/client';
}
</script>

<template>
  <TopBar title="Rewards" :back-fallback="homePath()" />

  <main v-if="game.profile && game.tierDef && game.tierProgressInfo" class="pb-10">
    <!-- ── 1 · Tier card ─────────────────────────────────────────────── -->
    <section class="page-section px-5 py-5">
      <div class="flex items-center gap-4">
        <TierBadge :tier="game.tierDef" size="lg" glow />
        <div class="min-w-0 flex-1">
          <div class="text-xs font-medium text-cui-mute tracking-wide uppercase">Current tier</div>
          <div class="font-display text-2xl leading-8 font-bold text-cui-ink mt-0.5">
            {{ game.tierDef.label }}
          </div>
          <div v-if="nextTier" class="text-xs text-cui-body mt-1">
            <span class="font-semibold text-cui-accent-deep">{{ xpPct }}%</span>
            of the way to {{ nextTier.label }}
          </div>
          <div v-else class="inline-flex items-center gap-1 text-xs font-medium text-cui-ok mt-1">
            <Icon name="sparkle" :size="12" aria-hidden="true" />
            Top of the ladder
          </div>
        </div>
      </div>

      <!-- XP meter -->
      <div class="mt-5">
        <div class="h-1.5 rounded-full bg-cui-panel overflow-hidden">
          <div
            class="h-full bg-cui-accent rounded-full transition-[width] duration-700 ease-out"
            :style="{ width: `${xpPct}%` }"
          />
        </div>
        <div class="flex justify-between text-xs text-cui-mute mt-1.5 tabular-nums">
          <span>
            <span class="font-semibold text-cui-ink">{{ xp.toLocaleString() }}</span> XP
          </span>
          <span v-if="nextTier">{{ nextTier.xpFloor.toLocaleString() }} XP unlocks {{ nextTier.label }}</span>
        </div>
      </div>

      <!-- Maintenance gate blocking the next tier -->
      <div
        v-if="game.tierProgressInfo.blockingGate"
        class="mt-3 flex items-start gap-2 text-xs text-cui-warn bg-cui-warn/10 border border-cui-warn/25 rounded-btn px-3 py-2 leading-snug"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-3.5 h-3.5 stroke-current fill-none shrink-0 mt-px"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01"
          />
        </svg>
        <span>Gate to next tier: {{ game.tierProgressInfo.blockingGate }}</span>
      </div>
    </section>

    <!-- ── 2 · Stat tiles ────────────────────────────────────────────── -->
    <section class="page-section px-5 py-4 grid grid-cols-3 gap-2.5">
      <div class="border border-cui-line rounded-card px-3 py-3 text-center">
        <div
          class="font-display text-xl font-bold text-cui-ink tabular-nums leading-7 inline-flex items-center gap-1.5"
        >
          <CoinGlyph :size="16" />
          {{ coinsDisplay.toLocaleString() }}
        </div>
        <div class="text-[10px] leading-4 font-medium text-cui-mute tracking-wide mt-0.5">
          COINS
        </div>
      </div>
      <div class="border border-cui-line rounded-card px-3 py-3 text-center">
        <div
          class="font-display text-xl font-bold text-cui-ink tabular-nums leading-7 inline-flex items-center gap-1"
        >
          {{ streakDisplay }}
          <Icon name="fire" :size="14" class="text-cui-warn" aria-hidden="true" />
        </div>
        <div class="text-[10px] leading-4 font-medium text-cui-mute tracking-wide mt-0.5">
          DAY STREAK
        </div>
      </div>
      <div
        :class="[
          'rounded-card px-3 py-3 text-center border',
          claimableDisplay > 0 ? 'border-cui-accent/40 bg-cui-accent/5' : 'border-cui-line',
        ]"
      >
        <div
          :class="[
            'font-display text-xl font-bold tabular-nums leading-7',
            claimableDisplay > 0 ? 'text-cui-accent-deep' : 'text-cui-ink',
          ]"
        >
          {{ claimableDisplay }}
        </div>
        <div class="text-[10px] leading-4 font-medium text-cui-mute tracking-wide mt-0.5">
          TO CLAIM
        </div>
      </div>
    </section>

    <!-- ── 3 · Quick actions ─────────────────────────────────────────── -->
    <section class="page-section fade-divide-y">
      <RouterLink
        to="/rewards/store"
        class="px-5 py-4 flex items-center gap-3 hover:bg-cui-panel transition-colors"
      >
        <span class="w-9 h-9 grid place-items-center text-cui-accent shrink-0">
          <Icon name="shopping-bag" :size="22" aria-hidden="true" />
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Coin store</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            Spend coins on boosts, cosmetics & perks
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-mute fill-none shrink-0"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </RouterLink>
      <RouterLink
        to="/rewards/invite"
        class="px-5 py-4 flex items-center gap-3 hover:bg-cui-panel transition-colors"
      >
        <span class="w-9 h-9 grid place-items-center text-cui-accent shrink-0">
          <Icon name="party" :size="22" aria-hidden="true" />
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Invite friends</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            You both earn coins when they join & order
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-mute fill-none shrink-0"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </RouterLink>
    </section>

    <!-- ── 4 · Quests ────────────────────────────────────────────────── -->
    <section class="page-section">
      <div class="px-5 pt-4 pb-3">
        <h2 class="text-base font-bold text-cui-ink">Quests</h2>
        <!-- Segmented cadence control -->
        <div class="mt-3 flex bg-cui-panel rounded-btn p-1">
          <button
            v-for="t in TABS"
            :key="t.key"
            type="button"
            :class="[
              'flex-1 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5',
              questTab === t.key ? 'bg-white text-cui-accent shadow-sm' : 'text-cui-mute',
            ]"
            @click="questTab = t.key"
          >
            {{ t.label }}
            <span
              v-if="claimableIn(t.key)"
              class="min-w-[18px] h-[18px] px-1 rounded-full bg-cui-accent text-white text-[10px] leading-4 font-medium grid place-items-center tabular-nums"
            >
              {{ claimableIn(t.key) }}
            </span>
          </button>
        </div>
        <p class="text-xs text-cui-mute mt-2">{{ activeTabMeta.sub }}</p>
      </div>

      <div class="fade-divide-y">
        <div
          v-for="q in questsByTab"
          :key="q.def.id"
          class="px-5 py-3.5 flex items-center gap-3.5"
        >
          <!-- Progress ring -->
          <span class="relative w-10 h-10 shrink-0 grid place-items-center">
            <svg viewBox="0 0 32 32" class="w-10 h-10 -rotate-90" aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill="none" stroke="#E2E8F0" stroke-width="3" />
              <circle
                cx="16"
                cy="16"
                r="13"
                fill="none"
                :stroke="q.completed ? '#059669' : '#4F46E5'"
                stroke-width="3"
                stroke-linecap="round"
                :stroke-dasharray="RING_C"
                :stroke-dashoffset="ringOffset(q.count, q.def.target)"
                class="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <svg
              v-if="q.completed"
              viewBox="0 0 24 24"
              class="absolute w-4 h-4 stroke-cui-ok fill-none"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span
              v-else
              class="absolute text-[10px] leading-4 font-semibold text-cui-body tabular-nums"
            >
              {{ q.count }}/{{ q.def.target }}
            </span>
          </span>

          <!-- Title + rewards -->
          <div class="flex-1 min-w-0">
            <div class="text-sm font-semibold text-cui-ink leading-snug">{{ q.def.title }}</div>
            <div class="flex items-center gap-2 mt-0.5 text-xs tabular-nums">
              <span class="font-semibold text-cui-accent-deep">+{{ q.def.coinReward }} coins</span>
              <span v-if="q.def.xpReward" class="text-cui-mute">·</span>
              <span v-if="q.def.xpReward" class="font-medium text-cui-body">
                +{{ q.def.xpReward }} XP
              </span>
            </div>
          </div>

          <!-- State -->
          <button
            v-if="q.claimable"
            type="button"
            class="shrink-0 px-4 py-2 rounded-full text-xs font-bold bg-cui-accent text-white hover:bg-cui-accent-deep transition-colors tap-press"
            @click="claim(q.def.id)"
          >
            Claim
          </button>
          <span
            v-else-if="q.claimed"
            class="shrink-0 text-[10px] leading-4 font-medium text-cui-ok bg-cui-ok/10 px-2 py-1 rounded-full uppercase tracking-wide"
          >
            Claimed
          </span>
        </div>

        <p v-if="!questsByTab.length" class="px-5 py-8 text-center text-sm text-cui-mute">
          Nothing here yet — check another tab.
        </p>
      </div>
    </section>
  </main>

  <main v-else class="min-h-[60vh] grid place-items-center text-cui-mute">Loading rewards…</main>
</template>

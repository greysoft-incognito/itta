<script setup lang="ts">
// The Rewards hub, the deep view of tier, XP, coins, streak, and the full quest catalog
// grouped by cadence. Lives under SharedLayout so both roles see their own ladder.
import { computed, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import StreakFlame from '@/components/gamification/StreakFlame.vue';
import TierBadge from '@/components/gamification/TierBadge.vue';
import Icon from '@/components/icons/Icon.vue';
import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';

const game = useGamificationStore();
const auth = useAuthStore();
const ui = useUiStore();

async function claim(questId: string) {
  const before = game.coins;
  const claimed = await game.claim(questId);
  if (!claimed) return;
  const earned = game.coins - before;
  if (earned > 0) {
    ui.coinBurst(earned, 'claim');
    ui.toast(`+${earned} coins claimed`, 'coin');
  }
}

onMounted(() => {
  if (auth.user && auth.role) game.ensure(auth.user.id, auth.role);
});

const daily = computed(() => game.allQuests.filter((q) => q.def.cadence === 'daily'));
const weekly = computed(() => game.allQuests.filter((q) => q.def.cadence === 'weekly'));
const milestones = computed(() => game.allQuests.filter((q) => q.def.cadence === 'milestone'));

const groups = computed(() => [
  { title: 'Daily', quests: daily.value, sub: 'Resets at midnight' },
  { title: 'Weekly', quests: weekly.value, sub: 'Resets every Monday' },
  { title: 'Milestones', quests: milestones.value, sub: 'Permanent achievements' },
]);

function pct(count: number, target: number) {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((count / target) * 100));
}

function homePath(): string {
  return auth.role === 'creator' ? '/creator' : '/client';
}
</script>

<template>
  <main v-if="game.profile && game.tierDef && game.tierProgressInfo">
    <HeroShell
      title="Rewards"
      :back-fallback="homePath()"
      gradient="linear-gradient(160deg, #0d1b2a, #1b2d45 55%, #2e4057)"
      decor-tone="mixed"
    >
      <!-- Big tier centerpiece -->
      <div class="flex flex-col items-center pb-1">
        <TierBadge :tier="game.tierDef" size="lg" glow />
        <div class="font-display text-2xl font-bold mt-2">{{ game.tierDef.label }}</div>
        <div v-if="game.tierProgressInfo.next" class="text-xs text-white/60 mt-1">
          {{ game.tierProgressInfo.xpPct }}% to
          <span class="font-bold text-gold">{{ game.tierProgressInfo.next.label }}</span>
        </div>
        <div v-else class="text-xs font-bold text-teal-light mt-1">Max tier ✦</div>
        <div
          v-if="game.tierProgressInfo.blockingGate"
          class="mt-2.5 text-[11px] font-semibold text-coral bg-coral/10 border border-coral/30 rounded-md px-2.5 py-1"
        >
          ⚠ Gate to next tier: {{ game.tierProgressInfo.blockingGate }}
        </div>
      </div>

      <!-- XP bar -->
      <div class="mt-4 max-w-xs mx-auto">
        <div class="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            class="h-full bg-gold transition-[width] duration-700 ease-out"
            :style="{ width: `${game.tierProgressInfo.xpPct}%` }"
          />
        </div>
        <div class="flex justify-between text-[10px] text-white/50 mt-1 tabular-nums">
          <span>{{ game.xp }} XP</span>
          <span v-if="game.tierProgressInfo.next"
            >→ {{ game.tierProgressInfo.next.xpFloor }} XP</span
          >
        </div>
      </div>

      <!-- Coin + streak chips -->
      <div class="mt-5 grid grid-cols-2 gap-2">
        <div
          class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-3 flex items-center gap-2"
        >
          <CoinChip tone="dark" />
          <span class="text-[10px] text-white/55 font-bold tracking-wider ml-auto">COINS</span>
        </div>
        <div
          class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-3 flex items-center gap-2"
        >
          <StreakFlame
            :days="game.streak?.current ?? 0"
            :freezes="game.streak?.freezes ?? 0"
            tone="dark"
          />
          <span class="text-[10px] text-white/55 font-bold tracking-wider ml-auto">STREAK</span>
        </div>
      </div>
    </HeroShell>

    <!-- Spend + Invite shortcuts -->
    <section class="px-5 pt-4 grid grid-cols-2 gap-2 bg-white">
      <RouterLink
        to="/rewards/store"
        class="bg-white border border-line rounded-card p-3.5 flex items-center gap-3 hover:border-gold transition-colors"
      >
        <span
          class="w-10 h-10 rounded-[14px] bg-gold-light grid place-items-center flex-shrink-0 text-gold-dark"
        >
          <Icon name="shopping-bag" :size="20" />
        </span>
        <div class="min-w-0">
          <div class="text-sm font-bold text-ink-1">Coin store</div>
          <div class="text-[11px] text-ink-3">Boosts · cosmetics · perks</div>
        </div>
      </RouterLink>
      <RouterLink
        to="/rewards/invite"
        class="bg-white border border-line rounded-card p-3.5 flex items-center gap-3 hover:border-gold transition-colors"
      >
        <span
          class="w-10 h-10 rounded-[14px] bg-coral-light grid place-items-center flex-shrink-0 text-coral"
        >
          <Icon name="party" :size="20" />
        </span>
        <div class="min-w-0">
          <div class="text-sm font-bold text-ink-1">Invite a friend</div>
          <div class="text-[11px] text-ink-3">Both of you earn coins</div>
        </div>
      </RouterLink>
    </section>

    <!-- Quests -->
    <section class="px-5 pt-5 pb-10 bg-white">
      <template v-for="(group, idx) in groups" :key="group.title">
        <div :class="['flex items-baseline justify-between mb-2.5', idx > 0 ? 'mt-6' : '']">
          <h2 class="text-sm font-bold text-ink-1">{{ group.title }}</h2>
          <span class="text-[10px] text-ink-3">{{ group.sub }}</span>
        </div>

        <div v-if="group.quests.length" class="grid gap-2">
          <article
            v-for="q in group.quests"
            :key="q.def.id"
            :class="[
              'bg-white rounded-card border p-3.5 flex items-center gap-3 transition-colors',
              q.claimable
                ? 'border-gold shadow-card'
                : q.claimed
                  ? 'border-line opacity-60'
                  : 'border-line',
            ]"
          >
            <div class="flex-1 min-w-0">
              <div class="text-sm font-bold text-ink-1 truncate">{{ q.def.title }}</div>
              <div class="mt-1.5 h-1 rounded-full bg-warm overflow-hidden">
                <div
                  class="h-full bg-gold transition-[width] duration-500 ease-out"
                  :style="{ width: `${pct(q.count, q.def.target)}%` }"
                />
              </div>
              <div class="flex items-center gap-3 mt-1">
                <span class="text-[10px] text-ink-3 tabular-nums"
                  >{{ q.count }}/{{ q.def.target }}</span
                >
                <span class="text-[10px] font-bold text-gold-dark"
                  >+{{ q.def.coinReward }}c</span
                >
                <span v-if="q.def.xpReward" class="text-[10px] font-bold text-navy-1"
                  >+{{ q.def.xpReward }}xp</span
                >
              </div>
            </div>
            <button
              v-if="q.claimable"
              class="px-3 py-1.5 rounded-btn text-xs font-bold bg-gold text-navy-1 tap-press transition hover:brightness-105"
              @click="claim(q.def.id)"
            >
              Claim
            </button>
            <span
              v-else-if="q.claimed"
              class="text-[10px] font-bold text-teal uppercase tracking-wider"
              >Claimed</span
            >
            <span
              v-else-if="q.completed"
              class="text-[10px] font-bold text-gold uppercase tracking-wider"
              >Done</span
            >
          </article>
        </div>
        <div v-else class="text-xs text-ink-3 italic">No quests in this group yet.</div>
      </template>
    </section>
  </main>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Loading rewards…</main>
</template>

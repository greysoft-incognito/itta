<script setup lang="ts">
// The Rewards hub, the deep view of tier, XP, coins, streak, and the full quest catalog
// grouped by cadence. Lives under SharedLayout so both roles see their own ladder.
import { computed, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import HeroDecor from '@/components/layout/HeroDecor.vue';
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
  return auth.role === 'tailor' ? '/tailor' : '/client';
}
</script>

<template>
  <main v-if="game.profile && game.tierDef && game.tierProgressInfo">
    <!-- Sticky header. Sits transparent over the hero gradient and
         the same icons stay white because the page below also opens
         on an ink-to-white fade — no scroll-flip needed. -->
    <header
      class="sticky top-0 z-40 px-5 pb-3 flex items-center justify-between text-white"
      style="padding-top: max(0.875rem, env(safe-area-inset-top))"
    >
      <BackButton :fallback="homePath()" tone="dark" />
      <h1 class="text-base font-bold">Rewards</h1>
      <span class="w-9 h-9" />
    </header>

    <!-- Hero. Vertical gradient that fades from deep ink at the top
         through indigo into pure white at the bottom, so the hero
         dissolves into the page surface rather than ending in a hard
         seam. A soft radial glow centred under the tier badge adds
         premium depth; doodles stay overlaid. Pull the header up
         behind the hero so the gradient flows under it. -->
    <section
      class="reward-hero relative overflow-hidden text-white px-5 pb-10 pt-2"
      style="
        margin-top: calc(-1 * (max(0.875rem, env(safe-area-inset-top)) + 3rem));
        padding-top: calc(max(0.875rem, env(safe-area-inset-top)) + 3.5rem);
      "
    >
      <HeroDecor tone="mixed" />
      <!-- Soft indigo glow ring under the tier badge — gives the
           centerpiece a sense of weight + depth. -->
      <div class="reward-hero-glow" aria-hidden="true" />

      <div class="relative z-10">
        <!-- Big tier centerpiece -->
        <div class="flex flex-col items-center pb-1">
          <TierBadge :tier="game.tierDef" size="lg" glow />
          <div class="font-display text-2xl font-bold mt-2">{{ game.tierDef.label }}</div>
          <div v-if="game.tierProgressInfo.next" class="text-xs text-white/60 mt-1">
            {{ game.tierProgressInfo.xpPct }}% to
            <span class="font-bold text-white">{{ game.tierProgressInfo.next.label }}</span>
          </div>
          <div v-else class="text-xs font-bold text-white/90 mt-1 inline-flex items-center gap-1">
            Max tier
            <Icon name="sparkle" :size="12" aria-hidden="true" />
          </div>
          <div
            v-if="game.tierProgressInfo.blockingGate"
            class="mt-2.5 text-xs font-medium text-cui-warn bg-cui-warn/15 border border-cui-warn/40 rounded-md px-2.5 py-1 inline-flex items-center gap-1.5"
          >
            <svg
              viewBox="0 0 24 24"
              class="w-3 h-3 stroke-current fill-none shrink-0"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01"
              />
            </svg>
            Gate to next tier: {{ game.tierProgressInfo.blockingGate }}
          </div>
        </div>

        <!-- XP bar -->
        <div class="mt-4 max-w-xs mx-auto">
          <div class="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              class="h-full bg-white transition-[width] duration-700 ease-out"
              :style="{ width: `${game.tierProgressInfo.xpPct}%` }"
            />
          </div>
          <div class="flex justify-between text-[10px] text-white/50 mt-1 tabular-nums">
            <span>{{ game.xp }} XP</span>
            <span v-if="game.tierProgressInfo.next">
              → {{ game.tierProgressInfo.next.xpFloor }} XP
            </span>
          </div>
        </div>

        <!-- Coin + streak chips. Surface drops from glass-on-ink to
             white card once the gradient fades — but here we stay
             inside the dark portion so the glass treatment still
             reads. -->
        <div class="mt-5 grid grid-cols-2 gap-2">
          <div
            class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-3 flex items-center gap-2"
          >
            <CoinChip tone="dark" />
            <span class="text-[10px] leading-4 text-white/55 font-medium tracking-wide ml-auto">
              COINS
            </span>
          </div>
          <div
            class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-3 flex items-center gap-2"
          >
            <StreakFlame
              :days="game.streak?.current ?? 0"
              :freezes="game.streak?.freezes ?? 0"
              tone="dark"
            />
            <span class="text-[10px] leading-4 text-white/55 font-medium tracking-wide ml-auto">
              STREAK
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- Spend + Invite shortcuts. Colour-tinted tiles that sit
         inside the hero's fade so they extend the hero palette
         instead of flatlining into white. Each tile gets its own
         gradient wash + bolder icon chip; the whole card is a big
         tap target with the primary CTA copy up top. -->
    <section class="reward-shortcuts px-5 pt-4 grid grid-cols-2 gap-2.5 bg-white">
      <RouterLink
        to="/rewards/store"
        class="reward-shortcut reward-shortcut--gold group"
      >
        <span class="reward-shortcut-icon">
          <Icon name="shopping-bag" :size="22" />
        </span>
        <div class="min-w-0 relative z-10">
          <div class="text-[14px] font-bold text-cui-ink leading-tight">Coin store</div>
          <div class="text-xs text-cui-accent-deep/85 mt-0.5 leading-snug">
            Boosts · perks
          </div>
        </div>
        <svg
          viewBox="0 0 24 24"
          class="reward-shortcut-arrow"
          fill="none"
          stroke="currentColor"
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
        class="reward-shortcut reward-shortcut--coral group"
      >
        <span class="reward-shortcut-icon">
          <Icon name="party" :size="22" />
        </span>
        <div class="min-w-0 relative z-10">
          <div class="text-[14px] font-bold text-cui-ink leading-tight">
            Invite a friend
          </div>
          <div class="text-xs text-cui-body mt-0.5 leading-snug">
            Both earn coins
          </div>
        </div>
        <svg
          viewBox="0 0 24 24"
          class="reward-shortcut-arrow"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </RouterLink>
    </section>

    <!-- Quests -->
    <section class="px-5 pt-5 pb-10 bg-white">
      <template v-for="(group, idx) in groups" :key="group.title">
        <div :class="['flex items-baseline justify-between mb-2.5', idx > 0 ? 'mt-6' : '']">
          <h2 class="text-sm font-bold text-cui-ink">{{ group.title }}</h2>
          <span class="text-xs text-cui-mute">{{ group.sub }}</span>
        </div>

        <div v-if="group.quests.length" class="grid gap-2">
          <article
            v-for="q in group.quests"
            :key="q.def.id"
            :class="[
              'bg-white rounded-card border p-3.5 flex items-center gap-3 transition-colors',
              q.claimable
                ? 'border-cui-accent shadow-card'
                : q.claimed
                  ? 'border-cui-line opacity-60'
                  : 'border-cui-line',
            ]"
          >
            <div class="flex-1 min-w-0">
              <div class="text-sm font-bold text-cui-ink truncate">{{ q.def.title }}</div>
              <div class="mt-1.5 h-1 rounded-full bg-cui-panel overflow-hidden">
                <div
                  class="h-full bg-cui-accent transition-[width] duration-500 ease-out"
                  :style="{ width: `${pct(q.count, q.def.target)}%` }"
                />
              </div>
              <div class="flex items-center gap-3 mt-1">
                <span class="text-[10px] leading-4 text-cui-mute tabular-nums"
                  >{{ q.count }}/{{ q.def.target }}</span
                >
                <span class="text-[10px] leading-4 font-semibold text-cui-accent-deep"
                  >+{{ q.def.coinReward }}c</span
                >
                <span v-if="q.def.xpReward" class="text-[10px] leading-4 font-semibold text-cui-ink"
                  >+{{ q.def.xpReward }}xp</span
                >
              </div>
            </div>
            <button
              v-if="q.claimable"
              class="px-3 py-1.5 rounded-btn text-xs font-bold bg-cui-accent text-white tap-press transition hover:bg-cui-accent-deep"
              @click="claim(q.def.id)"
            >
              Claim
            </button>
            <span
              v-else-if="q.claimed"
              class="text-[10px] leading-4 font-medium text-cui-ok uppercase tracking-wide"
              >Claimed</span
            >
            <span
              v-else-if="q.completed"
              class="text-[10px] leading-4 font-medium text-cui-accent-deep uppercase tracking-wide"
              >Done</span
            >
          </article>
        </div>
        <div v-else class="text-xs text-cui-mute italic">No quests in this group yet.</div>
      </template>
    </section>
  </main>

  <main v-else class="min-h-[60vh] grid place-items-center text-cui-mute">Loading rewards…</main>
</template>

<style scoped>
/* Vertical gradient that dissolves the hero into the page surface.
   Top: deep ink. Middle: ink with an indigo cast. Bottom: pure
   white — same colour as the sections below — so the seam between
   hero and content disappears. No hard edge, no banner shadow;
   fluid + slick. */
.reward-hero {
  background:
    linear-gradient(
      180deg,
      #0f172a 0%,
      #1e1b4b 28%,
      #312e81 58%,
      rgba(55, 48, 163, 0.45) 82%,
      #ffffff 100%
    );
}

/* Centre glow under the tier badge. Big, soft, indigo-tinted —
   gives the centerpiece weight without painting a halo on the
   tier badge itself (the badge handles its own glow). */
.reward-hero-glow {
  position: absolute;
  top: 18%;
  left: 50%;
  width: 320px;
  height: 320px;
  transform: translate(-50%, -10%);
  background: radial-gradient(
    ellipse at center,
    rgba(129, 140, 248, 0.25) 0%,
    rgba(129, 140, 248, 0.09) 35%,
    rgba(129, 140, 248, 0) 65%
  );
  pointer-events: none;
  filter: blur(2px);
}

/* Vibrant shortcut tiles that sit inside the hero's fade zone.
   Each tile is a colour-tinted card with a diagonal gradient, a
   bold icon chip, and a right-side chevron. The two colour tones
   (indigo + slate) extend the hero's palette so the fade lands on
   something rich, not on a pair of hairline boxes. */
.reward-shortcut {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem 1rem;
  border-radius: 20px;
  overflow: hidden;
  transition:
    transform 180ms ease-out,
    box-shadow 180ms ease-out;
}
.reward-shortcut:active {
  transform: scale(0.98);
}
.reward-shortcut-icon {
  position: relative;
  z-index: 1;
  width: 44px;
  height: 44px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  color: white;
  background: currentColor;
  box-shadow: 0 6px 14px -6px rgba(15, 14, 12, 0.35);
}
.reward-shortcut-icon > * {
  color: white;
}
.reward-shortcut-arrow {
  position: absolute;
  right: 0.85rem;
  top: 50%;
  transform: translateY(-50%);
  width: 14px;
  height: 14px;
  opacity: 0.5;
  transition: transform 180ms ease-out, opacity 180ms ease-out;
}
.reward-shortcut:hover .reward-shortcut-arrow,
.reward-shortcut:focus-visible .reward-shortcut-arrow {
  transform: translate(3px, -50%);
  opacity: 0.9;
}

/* Indigo tile — coin store. Soft indigo gradient with a subtle
   lower-right glow. Border is accent-tinted so the whole card
   reads as a coloured chip, not a white card with an accent. */
.reward-shortcut--gold {
  background:
    radial-gradient(
      ellipse at 88% 120%,
      rgba(79, 70, 229, 0.22),
      rgba(79, 70, 229, 0) 60%
    ),
    linear-gradient(135deg, #eef2ff 0%, #e0e7ff 65%, #c7d2fe 100%);
  border: 1px solid rgba(79, 70, 229, 0.35);
  color: #3730a3; /* accent-deep — drives the icon chip background */
}
.reward-shortcut--gold .reward-shortcut-arrow {
  color: #3730a3;
}

/* Slate tile — invite. Same recipe, cool slate end so the pair
   reads as one family with two weights. */
.reward-shortcut--coral {
  background:
    radial-gradient(
      ellipse at 88% 120%,
      rgba(100, 116, 139, 0.2),
      rgba(100, 116, 139, 0) 60%
    ),
    linear-gradient(135deg, #f8fafc 0%, #eef2f7 65%, #dbe3ec 100%);
  border: 1px solid rgba(100, 116, 139, 0.35);
  color: #64748b; /* slate — drives the icon chip background */
}
.reward-shortcut--coral .reward-shortcut-arrow {
  color: #64748b;
}
</style>

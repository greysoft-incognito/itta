<script setup lang="ts">
// Dev-only harness to exercise the gamification engine (Phase 0). Not linked in nav.
// Visit /dev/gamification. Fire events, watch coins/xp/tier/streak/quests react.
import { computed, onMounted, ref, watch } from 'vue';
import { useGamificationStore } from '@/stores/gamification';
import { useAuthStore } from '@/stores/auth';
import type { GamificationEventType, UserRole } from '@/types/domain';

const game = useGamificationStore();
const auth = useAuthStore();

const role = ref<UserRole>(auth.role ?? 'sewee');
const userId = computed(() => auth.user?.id ?? `dev-${role.value}`);
const reliability = ref(50);

function reseed() {
  game.reset();
  game.ensure(userId.value, role.value);
}

onMounted(() => game.ensure(userId.value, role.value));
watch(role, reseed);

const sharedEvents: GamificationEventType[] = ['app-open', 'order-completed'];
const seweeEvents: GamificationEventType[] = [
  'design-saved',
  'marketplace-viewed',
  'fashioner-viewed',
  'fashioner-followed',
  'measurement-profile-completed',
  'profile-completed',
  'order-placed',
  'review-left',
];
const fashionerEvents: GamificationEventType[] = [
  'request-responded',
  'milestone-updated',
  'bid-placed',
  'five-star-received',
  'review-replied',
  'portfolio-published',
  'catalog-created',
  'referral-converted',
];

const eventButtons = computed(() => [
  ...sharedEvents,
  ...(role.value === 'sewee' ? seweeEvents : fashionerEvents),
]);

function fire(type: GamificationEventType, meta?: Record<string, string | number | boolean>) {
  game.track(type, meta ? { meta } : {});
}
function applyReliability() {
  game.track('milestone-updated', { meta: { reliability: reliability.value } });
}
</script>

<template>
  <main class="min-h-screen bg-cream p-4 pb-24 text-ink-1">
    <h1 class="text-lg font-bold mb-1">Gamification dev harness</h1>
    <p class="text-xs text-ink-3 mb-4">Phase 0 substrate. Not part of the product UI.</p>

    <!-- Role + reset -->
    <div class="flex items-center gap-2 mb-4">
      <button
        v-for="r in ['sewee', 'fashioner'] as UserRole[]"
        :key="r"
        :class="[
          'px-3 py-1.5 rounded-btn text-xs font-bold border',
          role === r ? 'bg-navy-1 text-white border-navy-1' : 'bg-white border-line',
        ]"
        @click="role = r"
      >
        {{ r }}
      </button>
      <button
        class="ml-auto px-3 py-1.5 rounded-btn text-xs font-bold bg-coral text-white"
        @click="reseed"
      >
        Reseed
      </button>
    </div>

    <!-- Headline stats -->
    <section v-if="game.profile" class="grid grid-cols-3 gap-2 mb-4">
      <div class="bg-white rounded-card p-3 border border-line">
        <div class="text-[10px] text-ink-3 font-bold">COINS</div>
        <div class="text-xl font-extrabold text-navy-1">{{ game.coins }}</div>
      </div>
      <div class="bg-white rounded-card p-3 border border-line">
        <div class="text-[10px] text-ink-3 font-bold">XP</div>
        <div class="text-xl font-extrabold text-navy-1">{{ game.xp }}</div>
      </div>
      <div class="bg-white rounded-card p-3 border border-line">
        <div class="text-[10px] text-ink-3 font-bold">STREAK</div>
        <div class="text-xl font-extrabold text-navy-1">
          {{ game.streak?.current
          }}<span class="text-xs text-ink-3"> · {{ game.streak?.freezes }}❄</span>
        </div>
      </div>
    </section>

    <!-- Tier -->
    <section v-if="game.tierDef" class="bg-white rounded-card p-3 border border-line mb-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-[10px] text-ink-3 font-bold">TIER ({{ game.tierDef.tone }})</div>
          <div class="text-lg font-extrabold text-navy-1">{{ game.tierDef.label }}</div>
        </div>
        <div v-if="game.tierProgressInfo?.next" class="text-right">
          <div class="text-[10px] text-ink-3">→ {{ game.tierProgressInfo.next.label }}</div>
          <div class="text-sm font-bold text-gold">{{ game.tierProgressInfo.xpPct }}% XP</div>
        </div>
        <div v-else class="text-xs font-bold text-teal">Max tier</div>
      </div>
      <div
        v-if="game.tierProgressInfo?.blockingGate"
        class="mt-2 text-[11px] text-coral font-semibold"
      >
        XP met — blocked by gate: {{ game.tierProgressInfo.blockingGate }}
      </div>
      <div class="mt-2 flex items-center gap-2">
        <input
          v-model.number="reliability"
          type="number"
          class="w-20 border border-line rounded px-2 py-1 text-sm"
        />
        <button
          class="px-3 py-1.5 rounded-btn text-xs font-bold bg-warm border border-line"
          @click="applyReliability"
        >
          Set reliability (test decay)
        </button>
      </div>
    </section>

    <!-- Fire events -->
    <section class="mb-4">
      <div class="text-xs font-bold text-ink-2 mb-2">Fire events</div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="t in eventButtons"
          :key="t"
          class="px-2.5 py-1.5 rounded-btn text-[11px] font-semibold bg-white border border-line hover:border-gold"
          @click="fire(t)"
        >
          {{ t }}
        </button>
        <button
          class="px-2.5 py-1.5 rounded-btn text-[11px] font-semibold bg-teal-light text-teal border border-teal/30"
          @click="fire('order-completed', { onTime: true })"
        >
          order-completed · onTime
        </button>
        <button
          class="px-2.5 py-1.5 rounded-btn text-[11px] font-semibold bg-teal-light text-teal border border-teal/30"
          @click="fire('order-completed', { early: true })"
        >
          order-completed · early
        </button>
      </div>
    </section>

    <!-- Spend -->
    <section class="mb-4">
      <div class="text-xs font-bold text-ink-2 mb-2">Spend coins</div>
      <div class="flex flex-wrap gap-1.5">
        <button
          class="px-2.5 py-1.5 rounded-btn text-[11px] font-semibold bg-white border border-line"
          @click="game.spend('boost-post', 100)"
        >
          Boost post (−100)
        </button>
        <button
          class="px-2.5 py-1.5 rounded-btn text-[11px] font-semibold bg-white border border-line"
          @click="game.spend('cosmetic-frame', 200)"
        >
          Cosmetic frame (−200)
        </button>
      </div>
    </section>

    <!-- Quests -->
    <section v-if="game.profile" class="mb-4">
      <div class="text-xs font-bold text-ink-2 mb-2">
        Quests ({{ game.claimableCount }} claimable)
      </div>
      <div class="grid gap-1.5">
        <div
          v-for="q in game.allQuests"
          :key="q.def.id"
          class="bg-white rounded-lg p-2.5 border border-line flex items-center gap-2"
        >
          <span class="text-[9px] font-bold uppercase text-ink-3 w-14">{{ q.def.cadence }}</span>
          <div class="flex-1 min-w-0">
            <div class="text-xs font-bold truncate">{{ q.def.title }}</div>
            <div class="text-[10px] text-ink-3">
              {{ q.count }}/{{ q.def.target }} · {{ q.def.coinReward }}c{{
                q.def.xpReward ? ` · ${q.def.xpReward}xp` : ''
              }}
            </div>
          </div>
          <button
            v-if="q.claimable"
            class="px-2.5 py-1 rounded-btn text-[11px] font-bold bg-gold text-navy-1"
            @click="game.claim(q.def.id)"
          >
            Claim
          </button>
          <span v-else-if="q.claimed" class="text-[10px] font-bold text-teal">claimed</span>
          <span v-else-if="q.completed" class="text-[10px] font-bold text-gold">done</span>
        </div>
      </div>
    </section>

    <!-- Raw profile -->
    <details class="bg-white rounded-card p-3 border border-line">
      <summary class="text-xs font-bold text-ink-2 cursor-pointer">Raw profile JSON</summary>
      <pre class="text-[10px] mt-2 overflow-x-auto">{{
        JSON.stringify(game.profile, null, 2)
      }}</pre>
    </details>
  </main>
</template>

<script setup lang="ts">
// Auto-rotating "moments" banner that lives at the top of the home pages.
// Computes a prioritised list of slides from the store (claim ready / tier gate / streak
// milestone / near-tier / one-quest-away / invite / welcome), rotates every ~4.8s, and
// surfaces ONE focused CTA per slide. Tap-to-navigate, indicator dots jump between slides.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useGamificationStore } from '@/stores/gamification';
import { streakMultiplier } from '@/utils/gamification';
import { useCountUp } from '@/composables/useCountUp';

type SlideKind = 'claim' | 'gate' | 'streak' | 'near-tier' | 'near-quest' | 'invite' | 'welcome';

interface Slide {
  id: string;
  kind: SlideKind;
  priority: number;
  eyebrow: string;
  headline: string;
  sub: string;
  cta: string;
  href: string;
  // Per-slide payloads used by the left visual zone
  value?: number;
  questPct?: number;
  tierLabel?: string;
}

const router = useRouter();
const game = useGamificationStore();

const ROTATE_MS = 4800;

const slides = computed<Slide[]>(() => {
  const out: Slide[] = [];
  const tier = game.tierDef;
  const tp = game.tierProgressInfo;
  const claim = game.claimableCount;
  const streak = game.streak?.current ?? 0;
  const mult = streakMultiplier(streak);

  if (claim > 0) {
    out.push({
      id: 'claim',
      kind: 'claim',
      priority: 100,
      eyebrow: 'READY TO CLAIM',
      headline: `${claim} reward${claim > 1 ? 's' : ''} waiting`,
      sub: 'Tap to collect, adds to your balance and your tier.',
      cta: 'Claim now',
      href: '/rewards',
      value: claim,
    });
  }

  if (tp?.blockingGate && tp.next) {
    out.push({
      id: 'gate',
      kind: 'gate',
      priority: 85,
      eyebrow: 'TIER GATE',
      headline: `XP met for ${tp.next.label}`,
      sub: `Unlock with ${tp.blockingGate.toLowerCase()}.`,
      cta: 'See what to do',
      href: '/rewards',
      tierLabel: tp.next.label,
    });
  }

  if (streak >= 7) {
    out.push({
      id: 'streak-high',
      kind: 'streak',
      priority: 80,
      eyebrow: `${streak} DAYS`,
      headline: `Multiplier ×${mult} unlocked`,
      sub: 'Open daily to keep your streak, and the bonus.',
      cta: "Today's quests",
      href: '/rewards',
      value: streak,
    });
  } else if (streak >= 3) {
    const left = 7 - streak;
    out.push({
      id: 'streak-mid',
      kind: 'streak',
      priority: 65,
      eyebrow: `${streak}-DAY STREAK`,
      headline: `Coins ×${mult} from quests`,
      sub: `${left} more day${left > 1 ? 's' : ''} to hit ×1.5.`,
      cta: "Today's quests",
      href: '/rewards',
      value: streak,
    });
  }

  if (tp?.next && tp.xpPct >= 60 && !tp.blockingGate) {
    out.push({
      id: 'near-tier',
      kind: 'near-tier',
      priority: 70,
      eyebrow: 'NEXT TIER',
      headline: `${tp.xpPct}% to ${tp.next.label}`,
      sub: 'Finish a few quests to seal it.',
      cta: 'View quests',
      href: '/rewards',
      questPct: tp.xpPct,
      tierLabel: tp.next.label,
    });
  }

  const nearQuest = game.allQuests.find(
    (q) => !q.completed && !q.claimed && q.count > 0 && q.count >= q.def.target - 1,
  );
  if (nearQuest) {
    out.push({
      id: `near-${nearQuest.def.id}`,
      kind: 'near-quest',
      priority: 60,
      eyebrow: 'ONE AWAY',
      headline: nearQuest.def.title,
      sub: `One more to earn +${nearQuest.def.coinReward} coins.`,
      cta: 'Continue',
      href: '/rewards',
      questPct: Math.round((nearQuest.count / nearQuest.def.target) * 100),
    });
  }

  // Always-available low-priority slides
  out.push({
    id: 'invite',
    kind: 'invite',
    priority: 25,
    eyebrow: 'GROW THE ATELIER',
    headline: 'Invite a friend, earn 200 coins',
    sub: 'You both win when they place their first order.',
    cta: 'Share invite',
    href: '/rewards',
  });

  if (tier) {
    out.push({
      id: 'welcome',
      kind: 'welcome',
      priority: 10,
      eyebrow: 'YOUR LADDER',
      headline: `You're a ${tier.label}`,
      sub: tp?.next ? `${tp.xpPct}% to ${tp.next.label}` : 'Max tier, atelier of atelier.',
      cta: 'Open Rewards',
      href: '/rewards',
      tierLabel: tier.label,
    });
  }

  return out.sort((a, b) => b.priority - a.priority).slice(0, 5);
});

const index = ref(0);
let timer = 0;

function next() {
  if (slides.value.length <= 1) return;
  index.value = (index.value + 1) % slides.value.length;
}
function start() {
  stop();
  if (slides.value.length > 1) timer = window.setInterval(next, ROTATE_MS);
}
function stop() {
  if (timer) {
    window.clearInterval(timer);
    timer = 0;
  }
}
function jump(i: number) {
  index.value = i;
  start();
}
function go() {
  if (current.value) router.push(current.value.href);
}

onMounted(start);
onUnmounted(stop);
watch(
  () => slides.value.length,
  () => {
    if (index.value >= slides.value.length) index.value = 0;
    start();
  },
);

const current = computed<Slide | null>(() => slides.value[index.value] ?? slides.value[0] ?? null);

// Live count-up of the claim number for the claim slide visual.
const claimCount = computed(() => game.claimableCount);
const displayedClaim = useCountUp(() => claimCount.value, 600);
</script>

<template>
  <div
    v-if="current"
    role="link"
    tabindex="0"
    :class="['banner-card cursor-pointer select-none', `banner-bg--${current.kind}`]"
    @click="go"
    @keydown.enter="go"
    @pointerdown="stop"
    @pointerup="start"
    @pointerleave="start"
  >
    <!-- Animated gold sweep (continuous) -->
    <div class="banner-sweep" />

    <!-- Floating gold particles -->
    <div class="banner-dots" aria-hidden="true">
      <span v-for="n in 12" :key="n" :class="`banner-dot banner-dot-${n}`" />
    </div>

    <!-- Slide content (crossfades on rotation) -->
    <Transition name="banner-fade" mode="out-in">
      <div :key="current.id" class="relative z-10 flex items-stretch gap-4 px-4 py-4 min-h-[132px]">
        <!-- Left visual zone, kind-specific -->
        <div class="shrink-0 flex items-center justify-center w-[88px]">
          <!-- CLAIM: stack of coins, top spinning slowly + halo -->
          <div v-if="current.kind === 'claim'" class="relative w-16 h-16">
            <span
              class="absolute inset-0 rounded-full"
              style="background: radial-gradient(circle, rgba(248, 220, 120, 0.4), transparent 65%)"
            />
            <!-- Stack -->
            <svg viewBox="0 0 64 64" class="absolute inset-0">
              <defs>
                <radialGradient id="coinGradA" cx="38%" cy="32%" r="60%">
                  <stop offset="0%" stop-color="#FCE9A8" />
                  <stop offset="55%" stop-color="#C9A84C" />
                  <stop offset="100%" stop-color="#8B6914" />
                </radialGradient>
              </defs>
              <!-- bottom coin -->
              <ellipse cx="32" cy="46" rx="20" ry="6" fill="#7A5C18" />
              <ellipse
                cx="32"
                cy="44"
                rx="20"
                ry="6"
                fill="url(#coinGradA)"
                stroke="#5C4509"
                stroke-width="0.6"
              />
              <!-- middle coin -->
              <ellipse cx="32" cy="38" rx="20" ry="6" fill="#7A5C18" />
              <ellipse
                cx="32"
                cy="36"
                rx="20"
                ry="6"
                fill="url(#coinGradA)"
                stroke="#5C4509"
                stroke-width="0.6"
              />
            </svg>
            <!-- top coin (spinning slowly via Y-scale fake-3D) -->
            <svg
              viewBox="0 0 64 64"
              class="absolute inset-0 spin-slow"
              style="transform-origin: 32px 28px"
            >
              <defs>
                <radialGradient id="coinGradB" cx="38%" cy="32%" r="60%">
                  <stop offset="0%" stop-color="#FCE9A8" />
                  <stop offset="55%" stop-color="#C9A84C" />
                  <stop offset="100%" stop-color="#8B6914" />
                </radialGradient>
              </defs>
              <circle
                cx="32"
                cy="28"
                r="20"
                fill="url(#coinGradB)"
                stroke="#5C4509"
                stroke-width="0.8"
              />
              <circle
                cx="32"
                cy="28"
                r="14"
                fill="none"
                stroke="#5C4509"
                stroke-width="0.7"
                opacity="0.6"
              />
              <text
                x="32"
                y="34"
                text-anchor="middle"
                font-size="18"
                font-weight="900"
                font-family="Georgia, serif"
                fill="#3A2A06"
              >
                I
              </text>
            </svg>
            <!-- Floating count badge -->
            <span
              class="absolute -top-1 -right-1 min-w-[22px] h-[22px] grid place-items-center px-1.5 rounded-full bg-coral text-white text-[11px] font-extrabold border-2 border-navy-1 tabular-nums"
            >
              {{ displayedClaim }}
            </span>
          </div>

          <!-- GATE: locked hex shield -->
          <div v-else-if="current.kind === 'gate'" class="relative w-16 h-16">
            <svg viewBox="0 0 64 64" class="w-full h-full">
              <defs>
                <linearGradient id="gateGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#FFB99E" />
                  <stop offset="60%" stop-color="#E0644A" />
                  <stop offset="100%" stop-color="#7E2916" />
                </linearGradient>
              </defs>
              <polygon
                points="32,4 56,18 56,46 32,60 8,46 8,18"
                fill="url(#gateGrad)"
                stroke="rgba(255,255,255,0.15)"
                stroke-width="1"
              />
              <!-- lock body -->
              <rect x="22" y="30" width="20" height="16" rx="2.5" fill="#1a0810" />
              <path
                d="M26 30 V25 a6 6 0 0 1 12 0 V30"
                fill="none"
                stroke="#1a0810"
                stroke-width="2.5"
              />
              <circle cx="32" cy="38" r="1.8" fill="#FFB99E" />
            </svg>
          </div>

          <!-- STREAK: big flame with day count overlay -->
          <div v-else-if="current.kind === 'streak'" class="relative w-16 h-20">
            <svg viewBox="0 0 24 32" class="w-full h-full flame-flicker">
              <defs>
                <linearGradient id="flameOuter" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stop-color="#FF6A2C" />
                  <stop offset="100%" stop-color="#FFC857" />
                </linearGradient>
                <linearGradient id="flameInner" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stop-color="#FFD27A" />
                  <stop offset="100%" stop-color="#FFFBE8" />
                </linearGradient>
              </defs>
              <path
                d="M12 1 C9 7 3 10 3 18 C3 26 8 31 12 31 C16 31 21 26 21 18 C21 13 17 11 16 7 C15 11 13 13 12 9 C12 6 13 4 12 1 Z"
                fill="url(#flameOuter)"
              />
              <path
                d="M12 11 C10 14 8 16 8 20 C8 25 10 28 12 28 C14 28 16 25 16 20 C16 17 14 14 12 11 Z"
                fill="url(#flameInner)"
              />
            </svg>
            <span
              class="absolute inset-0 grid place-items-center text-white font-extrabold font-display text-lg drop-shadow"
              style="text-shadow: 0 1px 3px rgba(0, 0, 0, 0.55)"
            >
              {{ current.value }}
            </span>
          </div>

          <!-- NEAR-TIER: hex with progress ring -->
          <div v-else-if="current.kind === 'near-tier'" class="relative w-[72px] h-[72px]">
            <svg width="72" height="72" viewBox="0 0 72 72" class="absolute inset-0 -rotate-90">
              <defs>
                <linearGradient id="bnrRingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#F8DC78" />
                  <stop offset="100%" stop-color="#C9A84C" />
                </linearGradient>
              </defs>
              <circle
                cx="36"
                cy="36"
                r="30"
                stroke="rgba(255,255,255,0.18)"
                stroke-width="3.5"
                fill="none"
              />
              <circle
                cx="36"
                cy="36"
                r="30"
                stroke="url(#bnrRingGrad)"
                stroke-width="3.5"
                fill="none"
                stroke-linecap="round"
                :stroke-dasharray="188.5"
                :stroke-dashoffset="188.5 - ((current.questPct ?? 0) / 100) * 188.5"
                style="transition: stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1)"
              />
            </svg>
            <svg viewBox="0 0 64 64" class="absolute inset-0 m-2 tier-glow">
              <defs>
                <linearGradient id="bnrTierGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#F8DC78" />
                  <stop offset="55%" stop-color="#C9A84C" />
                  <stop offset="100%" stop-color="#7A5C18" />
                </linearGradient>
              </defs>
              <polygon
                points="32,4 56,18 56,46 32,60 8,46 8,18"
                fill="url(#bnrTierGrad)"
                stroke="rgba(0,0,0,0.22)"
                stroke-width="1"
              />
              <polygon
                points="32,18 44,30 32,46 20,30"
                fill="rgba(255,255,255,0.92)"
                stroke="rgba(0,0,0,0.2)"
                stroke-width="0.5"
              />
            </svg>
          </div>

          <!-- NEAR-QUEST: progress ring with checkmark slot -->
          <div v-else-if="current.kind === 'near-quest'" class="relative w-16 h-16">
            <svg viewBox="0 0 64 64" class="absolute inset-0 -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="rgba(255,255,255,0.16)"
                stroke-width="4"
                fill="none"
              />
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="#F8DC78"
                stroke-width="4"
                fill="none"
                stroke-linecap="round"
                :stroke-dasharray="163.36"
                :stroke-dashoffset="163.36 - ((current.questPct ?? 0) / 100) * 163.36"
                style="transition: stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1)"
              />
            </svg>
            <span
              class="absolute inset-0 grid place-items-center text-white font-extrabold tabular-nums"
            >
              {{ current.questPct }}%
            </span>
          </div>

          <!-- INVITE: two figures + arrow -->
          <div v-else-if="current.kind === 'invite'" class="relative w-16 h-16">
            <span
              class="absolute inset-0 rounded-full"
              style="background: radial-gradient(circle, rgba(143, 79, 184, 0.4), transparent 65%)"
            />
            <svg viewBox="0 0 64 64" class="absolute inset-0">
              <!-- left figure -->
              <circle cx="22" cy="22" r="7" fill="#F8DC78" />
              <path d="M10 46 a12 12 0 0 1 24 0" fill="#F8DC78" />
              <!-- right figure -->
              <circle cx="44" cy="26" r="6" fill="rgba(255,255,255,0.9)" />
              <path d="M34 46 a10 10 0 0 1 20 0" fill="rgba(255,255,255,0.9)" />
              <!-- arrow -->
              <path
                d="M30 18 L40 18 M37 15 L40 18 L37 21"
                stroke="#0D1B2A"
                stroke-width="2.5"
                fill="none"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>

          <!-- WELCOME: hex badge solo -->
          <div v-else class="relative w-16 h-16 tier-glow">
            <svg viewBox="0 0 64 64" class="w-full h-full">
              <defs>
                <linearGradient id="bnrWelcomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#F8DC78" />
                  <stop offset="55%" stop-color="#C9A84C" />
                  <stop offset="100%" stop-color="#7A5C18" />
                </linearGradient>
              </defs>
              <polygon
                points="32,4 56,18 56,46 32,60 8,46 8,18"
                fill="url(#bnrWelcomeGrad)"
                stroke="rgba(0,0,0,0.22)"
                stroke-width="1"
              />
              <polygon points="32,18 44,30 32,46 20,30" fill="rgba(255,255,255,0.9)" />
            </svg>
          </div>
        </div>

        <!-- Right text + CTA -->
        <div class="flex-1 min-w-0 flex flex-col justify-center">
          <div class="text-[10px] font-extrabold tracking-[0.18em] text-gold">
            {{ current.eyebrow }}
          </div>
          <div
            class="font-display text-[18px] font-extrabold leading-tight text-white mt-0.5 line-clamp-2"
          >
            {{ current.headline }}
          </div>
          <div class="text-[11.5px] text-white/65 mt-1 leading-snug line-clamp-2">
            {{ current.sub }}
          </div>
          <div class="mt-2.5 self-start">
            <span
              class="cta-pulse inline-flex items-center gap-1.5 text-xs font-extrabold text-navy-1 bg-gold px-3 py-1.5 rounded-btn tap-press"
            >
              {{ current.cta }}
              <svg
                class="w-3 h-3 stroke-navy-1 fill-none"
                viewBox="0 0 24 24"
                stroke-width="2.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Indicator dots -->
    <div
      v-if="slides.length > 1"
      class="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5 z-20"
    >
      <button
        v-for="(s, i) in slides"
        :key="s.id"
        type="button"
        :class="[
          'h-1 rounded-full transition-all duration-500',
          i === index ? 'w-6 bg-gold' : 'w-1.5 bg-white/30 hover:bg-white/50',
        ]"
        :aria-label="`Show slide ${i + 1}`"
        @click.stop.prevent="jump(i)"
      />
    </div>
  </div>
</template>

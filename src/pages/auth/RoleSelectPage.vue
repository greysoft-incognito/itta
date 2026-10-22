<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import AppButton from '@/components/ui/AppButton.vue';
import type { UserRole } from '@/types/domain';

const router = useRouter();
const selected = ref<UserRole | null>(null);

// Role choices rendered as a calm row picker (see template). Icons
// are inlined directly in the template per-role (SVG namespace
// quirks make v-html into <svg> unreliable across browsers).
interface RoleOption {
  role: UserRole;
  title: string;
  sub: string;
}
const roleOptions: RoleOption[] = [
  { role: 'client', title: 'Get clothes made', sub: 'Save measurements, find a tailor.' },
  { role: 'tailor', title: 'Take on jobs', sub: 'Portfolio, bids, orders, payouts.' },
  { role: 'seller', title: 'Sell fabric or ready-mades', sub: 'Storefront, listings, fulfilment.' },
];

function pick(role: UserRole) {
  selected.value = role;
}
function next() {
  if (!selected.value) return;
  void router.push({ path: '/auth/register', query: { role: selected.value } });
}
</script>

<template>
  <main class="min-h-screen bg-white md:bg-cui-panel md:grid md:place-items-center md:py-10">
    <div
      class="flex flex-col min-h-screen md:min-h-0 md:w-full md:max-w-md md:bg-white md:rounded-[32px] md:shadow-[0_30px_70px_-22px_rgba(13,27,42,0.35)] md:overflow-hidden"
    >
      <!-- Hero pillow -->
      <section
        class="relative overflow-hidden text-white px-5 pb-10 rounded-b-[36px] md:rounded-b-[28px]"
        style="
          background: linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%);
          padding-top: max(0.875rem, env(safe-area-inset-top));
        "
      >
        <HeroDecor tone="mixed" />

        <div class="relative z-10 flex items-center justify-between mb-7">
          <BackButton fallback="/" tone="dark" />
          <span class="w-[72px] h-[72px] rounded-full bg-white grid place-items-center shadow-card">
            <AppLogo tone="dark" :height="40" />
          </span>
          <span class="w-9 h-9" />
        </div>

        <div class="relative z-10 text-center">
          <div class="text-xs font-medium tracking-[0.22em] text-white/80">STEP 1 OF 2</div>
          <h1 class="font-display text-4xl font-bold mt-2 leading-[1.05]">
            Which side of Itta are you on?
          </h1>
          <p class="text-sm text-white/70 mt-3 max-w-xs mx-auto leading-relaxed">
            Tell us how you'll use Itta. You can add a second role from settings later.
          </p>
        </div>
      </section>

      <!-- Role list. Refined row picker, not chunky cards: a slim
           soft-circle icon, an action-first title, a one-line
           subtitle. Selection state fills the whole row with accent
           indigo and swaps the chevron for a check, the row colour
           IS the affordance, so the right-side radio dot is gone.
           No competing per-role tile colours, the three
           options now share a calm visual baseline so the eye picks
           on copy + chevron, not chroma. -->
      <section class="px-5 pt-6 pb-4 grid gap-2">
        <button
          v-for="opt in roleOptions"
          :key="opt.role"
          type="button"
          :class="[
            'group text-left rounded-[18px] px-4 py-4 flex items-center gap-4 transition-colors',
            selected === opt.role
              ? 'bg-cui-accent text-white'
              : 'bg-white border border-cui-line hover:border-cui-accent/40',
          ]"
          :aria-pressed="selected === opt.role"
          @click="pick(opt.role)"
        >
          <span
            :class="[
              'w-10 h-10 rounded-full grid place-items-center flex-shrink-0 transition-colors',
              selected === opt.role ? 'bg-white/[0.12]' : 'bg-cui-panel',
            ]"
          >
            <svg
              viewBox="0 0 24 24"
              :class="[
                'w-[18px] h-[18px] fill-none transition-colors',
                selected === opt.role ? 'stroke-white' : 'stroke-cui-ink',
              ]"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <template v-if="opt.role === 'client'">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </template>
              <template v-else-if="opt.role === 'tailor'">
                <path
                  d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"
                />
              </template>
              <template v-else>
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </template>
            </svg>
          </span>
          <div class="flex-1 min-w-0">
            <div
              :class="[
                'text-[15px] font-bold leading-tight',
                selected === opt.role ? 'text-white' : 'text-cui-ink',
              ]"
            >
              {{ opt.title }}
            </div>
            <p
              :class="[
                'text-[12px] mt-0.5 leading-snug truncate',
                selected === opt.role ? 'text-white/70' : 'text-cui-mute',
              ]"
            >
              {{ opt.sub }}
            </p>
          </div>
          <span
            :class="[
              'w-7 h-7 rounded-full grid place-items-center flex-shrink-0 transition-colors',
              selected === opt.role
                ? 'bg-white text-cui-accent'
                : 'text-cui-mute group-hover:text-cui-body',
            ]"
            aria-hidden="true"
          >
            <svg
              v-if="selected === opt.role"
              viewBox="0 0 24 24"
              class="w-3.5 h-3.5 stroke-current fill-none"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              class="w-4 h-4 stroke-current fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </span>
        </button>
      </section>

      <!-- Sticky continue + log-in link -->
      <div
        class="mt-auto px-5 pt-4 bg-white border-t border-cui-line"
        style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
      >
        <AppButton variant="primary" :disabled="!selected" @click="next">Continue</AppButton>
        <div class="text-center text-xs text-cui-mute mt-3">
          Already have an account?
          <RouterLink to="/auth/login" class="text-cui-accent font-bold ml-1">Log in</RouterLink>
        </div>
      </div>
    </div>
  </main>
</template>

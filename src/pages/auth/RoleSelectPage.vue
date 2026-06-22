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

function pick(role: UserRole) {
  selected.value = role;
}
function next() {
  if (!selected.value) return;
  void router.push({ path: '/auth/register', query: { role: selected.value } });
}
</script>

<template>
  <main class="min-h-screen bg-white md:bg-warm/50 md:grid md:place-items-center md:py-10">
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
          <div class="text-[10px] font-extrabold tracking-[0.22em] text-gold">STEP 1 OF 2</div>
          <h1 class="font-display text-4xl font-extrabold mt-2 leading-[1.05]">
            Which side of Itta are you on?
          </h1>
          <p class="text-sm text-white/70 mt-3 max-w-xs mx-auto leading-relaxed">
            Tell us how you'll use Itta. You can add a second role from settings later.
          </p>
        </div>
      </section>

      <!-- Role cards -->
      <section class="px-5 pt-6 pb-4 grid gap-3">
        <button
          type="button"
          :class="[
            'text-left bg-white border-[1.5px] rounded-card p-5 transition-all',
            selected === 'client'
              ? 'border-navy-1 ring-4 ring-navy-1/10 shadow-card'
              : 'border-line hover:border-gold',
          ]"
          @click="pick('client')"
        >
          <div class="flex items-start gap-4">
            <div
              class="w-14 h-14 rounded-[16px] bg-gold-light grid place-items-center flex-shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                class="w-7 h-7 stroke-gold-dark fill-none"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <div class="font-display text-xl font-extrabold text-ink-1">I'm a Client</div>
              <p class="text-[13px] text-ink-2 mt-1 leading-relaxed">
                I want custom clothes made. I'll save my measurements and find creators.
              </p>
            </div>
            <span
              :class="[
                'w-6 h-6 rounded-full border-2 grid place-items-center flex-shrink-0 mt-1 transition-colors',
                selected === 'client' ? 'bg-navy-1 border-navy-1' : 'border-line',
              ]"
            >
              <svg
                v-if="selected === 'client'"
                viewBox="0 0 24 24"
                class="w-3.5 h-3.5 stroke-white fill-none"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
          </div>
        </button>

        <button
          type="button"
          :class="[
            'text-left bg-white border-[1.5px] rounded-card p-5 transition-all',
            selected === 'creator'
              ? 'border-navy-1 ring-4 ring-navy-1/10 shadow-card'
              : 'border-line hover:border-gold',
          ]"
          @click="pick('creator')"
        >
          <div class="flex items-start gap-4">
            <div
              class="w-14 h-14 rounded-[16px] bg-teal-light grid place-items-center flex-shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                class="w-7 h-7 stroke-teal fill-none"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path
                  d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"
                />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <div class="font-display text-xl font-extrabold text-ink-1">I'm a Creator</div>
              <p class="text-[13px] text-ink-2 mt-1 leading-relaxed">
                I'm a tailor or designer. I want jobs, a portfolio, and a way to manage orders.
              </p>
            </div>
            <span
              :class="[
                'w-6 h-6 rounded-full border-2 grid place-items-center flex-shrink-0 mt-1 transition-colors',
                selected === 'creator' ? 'bg-navy-1 border-navy-1' : 'border-line',
              ]"
            >
              <svg
                v-if="selected === 'creator'"
                viewBox="0 0 24 24"
                class="w-3.5 h-3.5 stroke-white fill-none"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
          </div>
        </button>

        <button
          type="button"
          :class="[
            'text-left bg-white border-[1.5px] rounded-card p-5 transition-all',
            selected === 'seller'
              ? 'border-navy-1 ring-4 ring-navy-1/10 shadow-card'
              : 'border-line hover:border-gold',
          ]"
          @click="pick('seller')"
        >
          <div class="flex items-start gap-4">
            <div
              class="w-14 h-14 rounded-[16px] bg-coral-light grid place-items-center flex-shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                class="w-7 h-7 stroke-coral fill-none"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 01-8 0" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <div class="font-display text-xl font-extrabold text-ink-1">I'm a Seller</div>
              <p class="text-[13px] text-ink-2 mt-1 leading-relaxed">
                I stock fabrics, ready-mades, or accessories. I want a storefront and fulfilment.
              </p>
            </div>
            <span
              :class="[
                'w-6 h-6 rounded-full border-2 grid place-items-center flex-shrink-0 mt-1 transition-colors',
                selected === 'seller' ? 'bg-navy-1 border-navy-1' : 'border-line',
              ]"
            >
              <svg
                v-if="selected === 'seller'"
                viewBox="0 0 24 24"
                class="w-3.5 h-3.5 stroke-white fill-none"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
          </div>
        </button>
      </section>

      <!-- Sticky continue + log-in link -->
      <div
        class="mt-auto px-5 pt-4 bg-white border-t border-line/50"
        style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
      >
        <AppButton variant="primary" :disabled="!selected" @click="next">Continue</AppButton>
        <div class="text-center text-xs text-ink-3 mt-3">
          Already have an account?
          <RouterLink to="/auth/login" class="text-navy-1 font-extrabold ml-1">Log in</RouterLink>
        </div>
      </div>
    </div>
  </main>
</template>

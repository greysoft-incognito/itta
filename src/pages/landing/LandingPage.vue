<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { DEMO_EMAILS, DEMO_PASSWORD } from '@/services/api/auth';
import type { UserRole } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();
const demoLoading = ref<UserRole | null>(null);

async function loginAsDemo(role: UserRole) {
  if (demoLoading.value) return;
  demoLoading.value = role;
  try {
    await auth.login({ email: DEMO_EMAILS[role], password: DEMO_PASSWORD }, role);
    await router.replace(auth.dashboardPath());
  } finally {
    demoLoading.value = null;
  }
}
</script>

<template>
  <main class="min-h-screen bg-cream flex flex-col">
    <!-- Hero -->
    <section
      class="relative overflow-hidden text-white px-6 pt-12 pb-14"
      style="background: linear-gradient(155deg, #0d1b2a 0%, #1b2d45 55%, #2e4057 130%)"
    >
      <div
        class="absolute -top-14 -right-12 w-48 h-48 rounded-full"
        style="background: rgba(201, 168, 76, 0.1)"
      />
      <div
        class="absolute -bottom-20 -left-8 w-40 h-40 rounded-full"
        style="background: rgba(74, 111, 165, 0.15)"
      />

      <div class="relative z-10">
        <div class="font-display text-4xl font-extrabold tracking-tight">
          I<span class="text-gold">TT</span>A
        </div>
        <p class="text-[11px] tracking-[2px] font-bold text-gold/80 mt-1">
          FASHION. MEASURED. CONNECTED.
        </p>
        <h1 class="mt-10 font-display text-4xl font-extrabold leading-[1.1]">
          Bespoke fashion,<br />built to fit.
        </h1>
        <p class="mt-4 text-white/70 text-base leading-relaxed max-w-sm">
          Itta is the operating system for bespoke clothing in Nigeria. Find a fashioner, save your
          measurements, send a sew request — track every stitch.
        </p>
      </div>
    </section>

    <!-- Value props -->
    <section class="px-6 py-10 grid gap-4">
      <article class="itta-card p-5">
        <div class="w-11 h-11 rounded-[14px] bg-gold-light grid place-items-center mb-3">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-gold-dark fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
        <h3 class="font-display text-lg font-bold text-ink-1">Smart measurement profile</h3>
        <p class="text-sm text-ink-2 mt-1 leading-relaxed">
          Save your body once. Itta attaches it to every sew request — no more chasing fashioners
          with photos of a tape measure.
        </p>
      </article>

      <article class="itta-card p-5">
        <div class="w-11 h-11 rounded-[14px] bg-teal-light grid place-items-center mb-3">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-teal fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M9 21V9" />
          </svg>
        </div>
        <h3 class="font-display text-lg font-bold text-ink-1">7-stage order tracking</h3>
        <p class="text-sm text-ink-2 mt-1 leading-relaxed">
          From request to delivery — see exactly where your outfit is. Photos from the fashioner at
          every milestone.
        </p>
      </article>

      <article class="itta-card p-5">
        <div class="w-11 h-11 rounded-[14px] bg-coral-light grid place-items-center mb-3">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-coral fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        </div>
        <h3 class="font-display text-lg font-bold text-ink-1">Open bids on sew posts</h3>
        <p class="text-sm text-ink-2 mt-1 leading-relaxed">
          Post what you want sewn. Browse and pick from real fashioners with verified ratings and
          portfolios.
        </p>
      </article>
    </section>

    <!-- Demo quick-login -->
    <section class="px-6 pb-2 mt-auto">
      <div class="bg-gold-light border border-gold/30 rounded-card p-4">
        <div class="flex items-center gap-2 mb-3">
          <span class="text-[9px] font-extrabold tracking-wider text-gold-dark bg-gold/25 px-2 py-0.5 rounded-md">
            ⚡ DEMO
          </span>
          <span class="text-[11px] text-ink-2 font-semibold">One-tap sign in — no backend</span>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            :disabled="!!demoLoading"
            :class="[
              'px-3 py-3 rounded-btn text-xs font-bold border-[1.5px] border-navy-1 bg-white text-navy-1 hover:bg-navy-1 hover:text-white transition-colors',
              demoLoading === 'sewee' && 'opacity-60',
            ]"
            @click="loginAsDemo('sewee')"
          >
            {{ demoLoading === 'sewee' ? 'Signing in…' : 'Enter as Sewee' }}
          </button>
          <button
            type="button"
            :disabled="!!demoLoading"
            :class="[
              'px-3 py-3 rounded-btn text-xs font-bold bg-gold text-navy-1 border-[1.5px] border-gold hover:bg-gold-dark hover:text-white hover:border-gold-dark transition-colors',
              demoLoading === 'fashioner' && 'opacity-60',
            ]"
            @click="loginAsDemo('fashioner')"
          >
            {{ demoLoading === 'fashioner' ? 'Signing in…' : 'Enter as Fashioner' }}
          </button>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="px-6 pb-8 pt-4">
      <RouterLink
        to="/auth/role"
        class="block w-full text-center bg-navy-1 text-white rounded-btn px-4 py-4 text-base font-bold transition-transform active:scale-[0.99]"
      >
        Get started
      </RouterLink>
      <RouterLink
        to="/auth/login"
        class="block w-full text-center mt-3 text-sm font-bold text-navy-1 py-3"
      >
        I already have an account
      </RouterLink>
    </section>
  </main>
</template>

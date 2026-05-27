<script setup lang="ts">
import { computed } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();

const isFashioner = computed(() => auth.role === 'fashioner');
const planName = computed(() => (isFashioner.value ? 'Itta Pro' : 'Itta Plus'));
const audience = computed(() => (isFashioner.value ? 'Fashioners' : 'Sewees'));

const seweePlusFeatures = [
  { icon: '🔓', title: 'Premium catalogs', body: 'See and request designs from premium-only catalogs.' },
  { icon: '📏', title: 'Unlimited measurement profiles', body: 'Save as many bodies as you need (multi-person households, history).' },
  { icon: '⭐', title: 'Priority in bid feeds', body: 'Your sew posts get surfaced first to top fashioners.' },
  { icon: '💸', title: 'Reduced marketplace fees', body: '0% platform fee on fabric orders.' },
  { icon: '❤️', title: 'Expanded wishlist', body: 'Save unlimited designs across catalogs.' },
];

const fashionerProFeatures = [
  { icon: '⚡', title: 'Boosted search visibility', body: 'Your profile ranks higher in Sewee discovery.' },
  { icon: '🥇', title: 'PRO badge', body: 'Trust signal — Sewees pick PRO fashioners 3× more often.' },
  { icon: '💎', title: 'Premium catalogs', body: 'Gate part of your portfolio behind Itta Plus.' },
  { icon: '📊', title: 'Advanced analytics', body: 'See profile views, conversion, churn — all in one place.' },
  { icon: '✨', title: 'Featured placement', body: 'Periodic placement on the home carousel.' },
  { icon: '♾️', title: 'Unlimited bids', body: 'Bid on as many public posts as you want.' },
];

const features = computed(() => (isFashioner.value ? fashionerProFeatures : seweePlusFeatures));
const monthlyPrice = computed(() => (isFashioner.value ? 4500 : 2500));
</script>

<template>
  <section class="sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">{{ planName }}</h1>
    <span class="w-9 h-9" />
  </section>

  <!-- Hero -->
  <section class="relative px-5 pt-8 pb-8 overflow-hidden text-white" style="background: linear-gradient(160deg,#0D1B2A,#1B2D45)">
    <div class="absolute -top-12 -right-10 w-44 h-44 rounded-full" style="background:rgba(201,168,76,0.15)" />
    <div class="absolute -bottom-16 -left-8 w-36 h-36 rounded-full" style="background:rgba(232,93,74,0.1)" />
    <div class="relative z-10">
      <div class="inline-flex items-center gap-1.5 bg-gold/15 border border-gold/30 px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider text-gold mb-3">
        ⚡ FOR {{ audience.toUpperCase() }}
      </div>
      <h1 class="font-display text-4xl font-extrabold leading-tight">{{ planName }}</h1>
      <p class="text-sm text-white/70 mt-2 leading-relaxed">
        Unlock {{ isFashioner ? 'more visibility and the tools to manage scale' : 'premium designs and a smoother experience' }}.
      </p>
      <div class="mt-5 flex items-baseline gap-1.5">
        <span class="font-display text-4xl font-extrabold text-gold">₦{{ monthlyPrice.toLocaleString() }}</span>
        <span class="text-sm text-white/60">/month</span>
      </div>
    </div>
  </section>

  <!-- Features -->
  <section class="px-5 py-6 grid gap-3">
    <article
      v-for="f in features"
      :key="f.title"
      class="bg-white border border-line rounded-card p-4 flex gap-3"
    >
      <span class="text-2xl flex-shrink-0">{{ f.icon }}</span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-ink-1">{{ f.title }}</div>
        <p class="text-[12px] text-ink-2 leading-relaxed mt-0.5">{{ f.body }}</p>
      </div>
    </article>
  </section>

  <!-- CTA -->
  <section class="px-5 pb-8 grid gap-2.5">
    <AppButton variant="gold">
      <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2.5" stroke-linecap="round">
        <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
      </svg>
      Start free trial · 14 days
    </AppButton>
    <p class="text-[11px] text-ink-3 text-center leading-relaxed">
      Cancel any time during the trial. After trial: ₦{{ monthlyPrice.toLocaleString() }}/month, billed monthly.
    </p>
  </section>
</template>

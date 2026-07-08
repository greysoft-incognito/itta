<script setup>
// Hero, itta client brand: deep navy backdrop with warm gold accents.
// Restrained: one navy gradient plus a single soft gold glow. Decorative
// layers are aria-hidden and pointer-events-none.
import { EVENT, SESSION_BATCHES } from '@/data/event.js';

const meta = [
  { icon: 'calendar', label: EVENT.dateLabel },
  { icon: 'pin', label: `${EVENT.venue} · ${EVENT.city}` },
];

// Session windows as one plain "a | b | c" string (attendees are batched).
const sessionsLine = SESSION_BATCHES.map((b) => b.label).join('  |  ');
</script>

<template>
  <section
    id="top"
    class="relative isolate overflow-hidden bg-navy-1 px-5 pb-20 pt-32 text-center sm:pb-28 sm:pt-40"
  >
    <!-- Navy gradient + a single soft gold glow -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -z-10"
      style="
        background:
          radial-gradient(55% 45% at 50% 0%, rgba(201, 168, 76, 0.22), transparent 70%),
          radial-gradient(50% 50% at 82% 20%, rgba(46, 64, 87, 0.55), transparent 70%),
          linear-gradient(180deg, var(--navy-2) 0%, var(--navy-1) 55%, var(--navy-0) 100%);
      "
    />

    <div class="mx-auto max-w-3xl animate-fade-up">
      <!-- Host / sponsor badge — deliberately prominent. GreyHobb wordmark in
           its brand two-tone (grey + maroon) on a white pill. -->
      <div class="mb-6 flex justify-center">
        <span
          class="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-semibold shadow-glow"
        >
          <svg class="h-3.5 w-3.5 text-gold" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13l1-8z" />
          </svg>
          <span class="text-body">Powered by</span>
          <span class="font-extrabold tracking-tight">
            <span style="color: #6b7280">Grey</span><span style="color: #7a1f2b">Hobb</span>
          </span>
        </span>
      </div>

      <h1 class="t-hero !text-white">{{ EVENT.name }}</h1>

      <div class="mx-auto mt-6 max-w-2xl space-y-1.5">
        <p
          v-for="line in EVENT.taglineLines"
          :key="line"
          class="t-body-lg !text-white/85"
        >
          {{ line }}
        </p>
      </div>

      <div class="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a href="#register" class="btn btn-on-dark btn-lg w-full sm:w-auto">
          Register now, it's free
        </a>
        <a href="#about" class="btn btn-lg w-full text-white sm:w-auto"
          style="border-color: rgba(255,255,255,0.28)">
          Learn more
        </a>
      </div>

      <p class="mt-5 text-sm font-medium text-gold">
        Attend in person in Kaduna, or join live online.
      </p>

      <!-- Event meta row -->
      <dl
        class="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 sm:mt-12 sm:flex-row sm:justify-center sm:gap-8"
      >
        <div
          v-for="m in meta"
          :key="m.label"
          class="flex items-center justify-center gap-2 text-sm font-medium text-white/70"
        >
          <svg
            class="h-4 w-4 shrink-0 text-gold"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <template v-if="m.icon === 'calendar'">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </template>
            <template v-else-if="m.icon === 'clock'">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </template>
            <template v-else>
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" />
              <circle cx="12" cy="10" r="3" />
            </template>
          </svg>
          <dd>{{ m.label }}</dd>
        </div>
      </dl>

      <!-- Sessions run in timed batches (attendees pick one when registering). -->
      <p class="mt-5 text-sm font-medium text-white/75 sm:mt-8">
        <span class="text-gold">Sessions run in batches:</span>
        <span class="mt-1 block tabular-nums sm:mt-0 sm:inline">{{ sessionsLine }}</span>
      </p>
    </div>
  </section>
</template>

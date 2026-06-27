<script setup lang="ts">
// Secondary CTA dropped into MeasurementEditPage. Deliberately quiet —
// manual entry is the primary path; this is an advanced shortcut. Tap
// routes to /client/measurements/:id/scan, the slide-up capture flow.

import { useRouter } from 'vue-router';

interface Props {
  /** The profile being measured. The flow needs this in the URL so it
   *  can persist back to the same profile without a back-channel. */
  profileId: string;
}
const props = defineProps<Props>();
const router = useRouter();

function open() {
  void router.push(`/client/profile/measurements/${props.profileId}/scan`);
}
</script>

<template>
  <button
    type="button"
    class="w-full mt-3 flex items-center gap-3 bg-warm/50 hover:bg-warm rounded-btn px-4 py-3 transition-colors text-left"
    @click="open"
  >
    <span class="w-9 h-9 rounded-full bg-navy-1 text-gold grid place-items-center shrink-0">
      <!-- Camera + sparkle: photo input that yields a smart pre-fill. -->
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 fill-none stroke-current"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
        />
        <circle cx="12" cy="13" r="4" />
      </svg>
    </span>
    <span class="min-w-0 flex-1">
      <span class="flex items-center gap-1.5">
        <span class="text-sm font-bold text-ink-1">Estimate from a photo</span>
        <span
          class="text-[9px] font-bold text-gold-dark bg-gold/15 px-1.5 py-0.5 rounded tracking-wider"
        >BETA</span>
      </span>
      <span class="block text-[11px] text-ink-3 mt-0.5 leading-tight">
        Snap a full-body photo and we'll pre-fill these fields. You verify every value.
      </span>
    </span>
    <svg
      viewBox="0 0 24 24"
      class="w-3.5 h-3.5 text-ink-3 fill-none stroke-current shrink-0"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  </button>
</template>

<script setup lang="ts">
// Secondary CTA dropped into MeasurementEditPage. Deliberately quiet -
// manual entry is the primary path; this is an advanced shortcut.
// Opens the scan modal as a UI-state overlay (no route swap) so the
// underlying edit page stays mounted while the modal slides up.
import { useUiStore } from '@/stores/ui';

interface Props {
  /** The profile being measured. The modal writes its results back to
   *  this profile via the measurements store. */
  profileId: string;
}
const props = defineProps<Props>();
const ui = useUiStore();

function open() {
  ui.openScan(props.profileId);
}
</script>

<template>
  <button
    type="button"
    class="w-full mt-3 flex items-center gap-3 bg-cui-panel hover:bg-cui-panel rounded-btn px-4 py-3 transition-colors text-left"
    @click="open"
  >
    <span class="w-9 h-9 rounded-full bg-cui-ink text-white grid place-items-center shrink-0">
      <!-- Camera + sparkle: photo input that yields a smart pre-fill. -->
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 fill-none stroke-current"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
        <circle cx="12" cy="13" r="4" />
      </svg>
    </span>
    <span class="min-w-0 flex-1">
      <span class="flex items-center gap-1.5">
        <span class="text-sm font-bold text-cui-ink">Estimate from a photo</span>
        <span
          class="text-[10px] leading-4 font-medium text-cui-accent-deep bg-cui-accent/10 px-1.5 py-0.5 rounded tracking-wide"
          >BETA</span
        >
      </span>
      <span class="block text-[11px] text-cui-mute mt-0.5 leading-tight">
        Snap a full-body photo and we'll pre-fill these fields. You verify every value.
      </span>
    </span>
    <svg
      viewBox="0 0 24 24"
      class="w-3.5 h-3.5 text-cui-mute fill-none stroke-current shrink-0"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  </button>
</template>

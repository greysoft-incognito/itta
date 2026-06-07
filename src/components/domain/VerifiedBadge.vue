<script setup lang="ts">
// Inline check icon next to a user name. Tier 1 = teal solid circle, Tier 2 =
// gold scalloped starburst (Twitter-style). The shape fully fills the 24x24
// viewBox so vertical alignment in flex rows is stable.
import { computed } from 'vue';
import type { AccountKyc, KycTier } from '@/types/domain';

interface Props {
  /** When viewing your own profile. */
  kyc?: AccountKyc | null;
  /** Server-projected tier for public profiles. */
  tier?: KycTier;
  /** Icon size in px. */
  size?: number;
}
const props = withDefaults(defineProps<Props>(), { size: 16 });

const resolvedTier = computed<KycTier>(() => {
  if (props.tier != null) return props.tier;
  if (!props.kyc || props.kyc.status !== 'verified') return 0;
  return props.kyc.tier;
});

const show = computed(() => resolvedTier.value >= 1);
const isPro = computed(() => resolvedTier.value >= 2);
</script>

<template>
  <span
    v-if="show"
    :class="['inline-flex items-center justify-center align-middle', isPro ? 'text-gold' : 'text-teal']"
    :title="isPro ? 'Pro Verified' : 'Verified'"
    :aria-label="isPro ? 'Pro Verified' : 'Verified'"
  >
    <!-- Pro Verified: Twitter-style scalloped starburst, check carved into the path. -->
    <svg
      v-if="isPro"
      :width="size"
      :height="size"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        class="fill-current"
        d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.19 1.91-2.19 3.34s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"
      />
    </svg>
    <!-- Verified (basic): solid circle with white check. -->
    <svg
      v-else
      :width="size"
      :height="size"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="11" class="fill-current" />
      <path
        d="M7.5 12.5 L10.5 15.5 L16.5 8.5"
        fill="none"
        stroke="white"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </span>
</template>

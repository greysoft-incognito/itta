<script setup lang="ts">
import { RouterLink } from 'vue-router';

interface Props {
  inProgressCount?: number;
  completedCount?: number;
  toReviewCount?: number;
  disputedCount?: number;
}
withDefaults(defineProps<Props>(), {
  inProgressCount: 0,
  completedCount: 0,
  toReviewCount: 0,
  disputedCount: 0,
});
</script>

<template>
  <!-- AliExpress-style stage strip. Each tile routes to the orders page;
       users scan workflow state at a glance and tap into the right bucket.
       Counts only render when non-zero. Sew orders don't have an
       awaiting-payment stage (payment is up-front via Paystack at request
       time), so the strip starts at "In progress". -->
  <section class="px-5 pt-5 pb-1 bg-white">
    <div class="flex items-center justify-between mb-2.5">
      <h2 class="text-sm font-bold text-cui-ink">My orders</h2>
      <RouterLink
        to="/client/orders"
        class="text-xs font-medium text-cui-accent hover:text-cui-accent-deep"
      >
        View all ›
      </RouterLink>
    </div>
    <div class="grid grid-cols-4 gap-1">
      <RouterLink
        :to="{ path: '/client/orders', query: { status: 'in-progress' } }"
        class="order-status"
      >
        <span class="order-status-icon">
          <svg
            viewBox="0 0 24 24"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="w-5 h-5 stroke-current fill-none"
          >
            <path d="M1 3h15v13H1z" />
            <path d="M16 8h4l3 3v5h-7" />
            <circle cx="6" cy="20" r="2" />
            <circle cx="19" cy="20" r="2" />
          </svg>
          <span v-if="inProgressCount" class="order-status-badge">{{ inProgressCount }}</span>
        </span>
        <span class="order-status-label">In progress</span>
      </RouterLink>
      <RouterLink
        :to="{ path: '/client/orders', query: { status: 'delivered' } }"
        class="order-status"
      >
        <span class="order-status-icon">
          <svg
            viewBox="0 0 24 24"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="w-5 h-5 stroke-current fill-none"
          >
            <path d="M21 11.5a8.5 8.5 0 11-4-7.2" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <span v-if="completedCount" class="order-status-badge">{{ completedCount }}</span>
        </span>
        <span class="order-status-label">Delivered</span>
      </RouterLink>
      <RouterLink
        :to="{ path: '/client/orders', query: { status: 'to-review' } }"
        class="order-status"
      >
        <span class="order-status-icon">
          <svg
            viewBox="0 0 24 24"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="w-5 h-5 stroke-current fill-none"
          >
            <polygon
              points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
            />
          </svg>
          <span v-if="toReviewCount" class="order-status-badge">{{ toReviewCount }}</span>
        </span>
        <span class="order-status-label">To review</span>
      </RouterLink>
      <RouterLink
        :to="{ path: '/client/orders', query: { status: 'disputed' } }"
        class="order-status"
      >
        <span class="order-status-icon">
          <svg
            viewBox="0 0 24 24"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="w-5 h-5 stroke-current fill-none"
          >
            <path
              d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span v-if="disputedCount" class="order-status-badge">{{ disputedCount }}</span>
        </span>
        <span class="order-status-label">Disputes</span>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.order-status {
  @apply flex flex-col items-center gap-1 px-1 py-1.5 text-cui-ink hover:text-cui-accent transition-colors;
}
.order-status-icon {
  @apply w-9 h-9 grid place-items-center relative text-cui-ink;
}
.order-status-label {
  @apply text-xs font-medium text-cui-body leading-4 text-center;
}
.order-status-badge {
  /* Mirrors NavCountBadge exactly, every icon count badge in the app
     shares one size and one colour. */
  @apply absolute top-0 -right-1.5 min-w-5 h-5 px-1 grid place-items-center text-xs font-medium text-white bg-cui-err rounded-full border border-white shadow-sm tabular-nums;
}
</style>

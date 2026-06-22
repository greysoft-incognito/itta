<script setup lang="ts">
// Operator overview: headline counts + moderation-queue depths + recent activity.
import { useRequest } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import { formatNaira } from '@/utils/format';

const { data: metrics, loading, error } = useRequest(() => adminApi.metrics(), { immediate: true });
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-5">Dashboard</h1>

    <div v-if="loading" class="text-ink-3 text-sm">Loading…</div>
    <div v-else-if="error" class="text-coral text-sm">Couldn’t load metrics.</div>

    <div v-else-if="metrics" class="grid gap-6">
      <!-- Headline stats -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase">Users</div>
          <div class="font-display text-3xl font-extrabold text-navy-1 mt-1">
            {{ metrics.users.total }}
          </div>
          <div class="text-xs text-ink-3 mt-1">
            {{ metrics.users.clients }} clients · {{ metrics.users.creators }} creators
            <span v-if="metrics.users.suspended" class="text-coral">
              · {{ metrics.users.suspended }} suspended</span
            >
          </div>
        </div>
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase">GMV</div>
          <div class="font-display text-3xl font-extrabold text-navy-1 mt-1">
            {{ formatNaira(metrics.revenue.gmv) }}
          </div>
          <div class="text-xs text-ink-3 mt-1">
            net {{ formatNaira(metrics.revenue.net) }} ·
            {{ formatNaira(metrics.revenue.refundedTotal) }} refunded
          </div>
        </div>
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase">Sew orders</div>
          <div class="font-display text-3xl font-extrabold text-navy-1 mt-1">
            {{ metrics.sewOrders.active }}
          </div>
          <div class="text-xs text-ink-3 mt-1">
            active · {{ metrics.sewOrders.completed }} done ·
            {{ metrics.sewOrders.disputed }} disputed
          </div>
        </div>
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase">Market orders</div>
          <div class="font-display text-3xl font-extrabold text-navy-1 mt-1">
            {{ metrics.marketplaceOrders.paid }}
          </div>
          <div class="text-xs text-ink-3 mt-1">
            paid · {{ metrics.marketplaceOrders.refunded }} refunded
          </div>
        </div>
      </div>

      <!-- Queues -->
      <div>
        <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-2">
          Needs attention
        </div>
        <div class="grid grid-cols-3 gap-4">
          <div class="bg-white border border-line rounded-card p-4">
            <div class="font-display text-2xl font-extrabold text-navy-1">
              {{ metrics.queues.openReports }}
            </div>
            <div class="text-xs text-ink-3">open reports</div>
          </div>
          <div class="bg-white border border-line rounded-card p-4">
            <div class="font-display text-2xl font-extrabold text-navy-1">
              {{ metrics.queues.openTickets }}
            </div>
            <div class="text-xs text-ink-3">open tickets</div>
          </div>
          <div class="bg-white border border-line rounded-card p-4">
            <div class="font-display text-2xl font-extrabold text-navy-1">
              {{ metrics.queues.activeDisputes }}
            </div>
            <div class="text-xs text-ink-3">active disputes</div>
          </div>
        </div>
      </div>

      <!-- Recent admin activity -->
      <div>
        <div class="text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-2">
          Recent admin activity
        </div>
        <div class="bg-white border border-line rounded-card divide-y divide-line">
          <div v-if="!metrics.recentActivity.length" class="px-4 py-3 text-sm text-ink-3">
            No activity yet.
          </div>
          <div
            v-for="(e, i) in metrics.recentActivity"
            :key="i"
            class="px-4 py-2.5 flex items-center justify-between text-sm"
          >
            <span class="font-semibold text-ink-1">{{ e.action }}</span>
            <span class="text-xs text-ink-3"
              >{{ e.targetType ?? '' }} {{ new Date(e.createdAt).toLocaleString() }}</span
            >
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';

const route = useRoute();
const id = route.params.id as string;

const { data: report, loading, send } = useRequest(() => adminApi.report(id), { immediate: true });

async function reload(): Promise<void> {
  await invalidateCache(adminApi.report(id));
  await send();
}

const status = ref('');
const resolution = ref('');
watch(
  report,
  (r) => {
    if (r) {
      status.value = r.status;
      resolution.value = r.resolution ?? '';
    }
  },
  { immediate: true },
);

const { run: save } = useAdminAction(
  () =>
    adminApi.updateReport(id, { status: status.value, resolution: resolution.value || undefined }),
  'Report updated',
  reload,
);

// Takedown only applies to content-bearing targets.
const CONTENT_TYPES = new Set(['sew-post', 'review']);
const { run: takedown } = useAdminAction(
  () => {
    const r = report.value;
    if (!r) throw new Error('Report not loaded');
    return adminApi.takedown(r.targetType, r.targetId, 'Report actioned');
  },
  'Content taken down',
  reload,
);

function reporterName(): string {
  const r = report.value?.reporter;
  if (!r) return 'Unknown';
  return [r.firstName, r.lastName].filter(Boolean).join(' ') || r.email || r.id;
}

function fmt(iso: string): string {
  return new Date(iso).toLocaleString();
}
</script>

<template>
  <section class="px-8 py-6 max-w-4xl mx-auto">
    <div v-if="loading && !report" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="report">
      <AdminPageHeader
        :title="`Report · ${report.reason}`"
        :sub="`${report.targetType} flagged`"
        back="/admin/reports"
      >
        <template #actions>
          <button
            v-if="CONTENT_TYPES.has(report.targetType)"
            class="inline-flex items-center gap-1.5 bg-coral-light text-coral text-sm font-bold px-3 py-2 rounded-btn hover:bg-coral/20"
            @click="takedown(undefined)"
          >
            <i class="ri-eye-off-line" /> Take down content
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-2 gap-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Report</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Target type</dt>
              <dd class="font-semibold">{{ report.targetType }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Target id</dt>
              <dd class="font-mono text-[11px] text-ink-2">{{ report.targetId }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Reason</dt>
              <dd class="font-semibold">{{ report.reason }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Filed</dt>
              <dd>{{ fmt(report.createdAt) }}</dd>
            </div>
          </dl>
          <p v-if="report.details" class="text-sm text-ink-2 mt-3 bg-warm rounded-lg px-3 py-2">
            {{ report.details }}
          </p>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Reporter</div>
          <div class="text-sm font-semibold text-ink-1">{{ reporterName() }}</div>
          <div class="text-xs text-ink-3">{{ report.reporter?.email }}</div>
        </div>
      </div>

      <div class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Moderation</div>
        <div class="grid gap-3">
          <label class="block">
            <span class="block text-xs font-bold text-ink-2 mb-1">Status</span>
            <select
              v-model="status"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            >
              <option value="pending">Pending</option>
              <option value="reviewing">Reviewing</option>
              <option value="actioned">Actioned</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </label>
          <label class="block">
            <span class="block text-xs font-bold text-ink-2 mb-1">Resolution note</span>
            <textarea
              v-model="resolution"
              rows="3"
              class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <div>
            <button
              class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn"
              @click="save(undefined)"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

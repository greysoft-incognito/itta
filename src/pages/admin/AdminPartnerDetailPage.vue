<script setup lang="ts">
// One partner: what it may receive, its status and credentials, and every read
// it has made of linked users' data.
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { usePagination, useWatcher } from '@/services/alova';
import {
  PARTNER_SCOPES,
  partnersApi,
  type PartnerAccessAction,
  type PartnerCredentials,
  type PartnerScope,
} from '@/services/api/partners';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import AdminPartnerCredentials from '@/components/admin/AdminPartnerCredentials.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const ui = useUiStore();
const id = computed(() => route.params.id as string);

const ACTION_LABEL: Record<PartnerAccessAction, string> = {
  link: 'Linked a user',
  sizes: 'Read sizes',
  fit: 'Fitted a size chart',
  measurements: 'Read exact measurements',
  unlink: 'Unlinked a user',
};

const {
  data: partner,
  loading,
  send: reloadPartner,
} = useWatcher(() => partnersApi.detail(id.value), [id], { immediate: true });

const scopes = ref<PartnerScope[]>([]);
const contactEmail = ref('');
watch(
  partner,
  (value) => {
    scopes.value = [...(value?.allowedScopes ?? [])];
    contactEmail.value = value?.contactEmail ?? '';
  },
  { immediate: true },
);

const dirty = computed(() => {
  if (!partner.value) return false;

  const before = [...partner.value.allowedScopes].sort().join(',');

  return (
    before !== [...scopes.value].sort().join(',') ||
    (partner.value.contactEmail ?? '') !== contactEmail.value.trim()
  );
});

const busy = ref(false);

async function save(): Promise<void> {
  if (!dirty.value || !scopes.value.length || busy.value) return;

  busy.value = true;
  try {
    await partnersApi.update(id.value, {
      allowedScopes: scopes.value,
      contactEmail: contactEmail.value.trim() || null,
    });
    ui.toast('Partner updated', 'success');
    await reloadPartner();
  } catch (err) {
    toastUserError(ui, err, "Couldn't update this partner.", 'admin:partner-update');
  } finally {
    busy.value = false;
  }
}

const confirmingStatus = ref(false);

async function toggleStatus(): Promise<void> {
  if (!partner.value || busy.value) return;

  const next = partner.value.status === 'active' ? 'suspended' : 'active';

  confirmingStatus.value = false;
  busy.value = true;
  try {
    await partnersApi.update(id.value, { status: next });
    ui.toast(next === 'active' ? 'Partner restored' : 'Partner suspended', 'success');
    await reloadPartner();
  } catch (err) {
    toastUserError(ui, err, "Couldn't change this partner's status.", 'admin:partner-status');
  } finally {
    busy.value = false;
  }
}

const confirmingRotate = ref(false);
const rotated = ref<PartnerCredentials | null>(null);

async function rotate(): Promise<void> {
  confirmingRotate.value = false;
  busy.value = true;
  try {
    rotated.value = await partnersApi.rotateSecret(id.value);
  } catch (err) {
    toastUserError(ui, err, "Couldn't rotate the secret.", 'admin:partner-rotate');
  } finally {
    busy.value = false;
  }
}

const action = ref<PartnerAccessAction | ''>('');
const {
  data: entries,
  loading: logLoading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
} = usePagination(
  (page, pageSize) =>
    partnersApi.accessLog(id.value, {
      page,
      perPage: pageSize,
      action: action.value || undefined,
    }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    initialPageSize: 25,
    watchingStates: [id, action],
  },
);
</script>

<template>
  <section class="px-8 py-6 max-w-5xl mx-auto">
    <div v-if="loading && !partner" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="partner">
      <AdminPageHeader :title="partner.name" :sub="partner.slug" back="/admin/partners">
        <template #actions>
          <button
            type="button"
            class="text-sm font-bold border border-line rounded-btn px-3 py-2 bg-white"
            :disabled="busy"
            @click="confirmingRotate = true"
          >
            Rotate secret
          </button>
          <button
            type="button"
            :class="[
              'text-sm font-bold rounded-btn px-3 py-2',
              partner.status === 'active' ? 'bg-cui-err text-white' : 'bg-teal text-white',
            ]"
            :disabled="busy"
            @click="confirmingStatus = true"
          >
            {{ partner.status === 'active' ? 'Suspend' : 'Restore' }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-2 gap-4 mb-6">
        <div class="bg-white border border-line rounded-card p-5">
          <div class="text-xs font-bold text-ink-2 mb-1">Status</div>
          <span
            :class="[
              'text-[11px] font-bold px-2 py-1 rounded-btn',
              partner.status === 'active'
                ? 'text-cui-ok bg-cui-ok/10'
                : 'text-cui-err bg-cui-err/10',
            ]"
          >
            {{ partner.status === 'active' ? 'Active' : 'Suspended' }}
          </span>
          <div class="text-xs font-bold text-ink-2 mt-4 mb-1">Client ID</div>
          <code class="text-xs break-all">{{ partner.clientId }}</code>
          <div class="text-xs font-bold text-ink-2 mt-4 mb-1">Added</div>
          <div class="text-sm">{{ new Date(partner.createdAt).toLocaleString() }}</div>
        </div>

        <div class="bg-white border border-line rounded-card p-5">
          <div class="text-xs font-bold text-ink-2 mb-1">Can receive</div>
          <label
            v-for="scope in PARTNER_SCOPES"
            :key="scope.value"
            class="flex items-start gap-2 text-sm py-1"
          >
            <input v-model="scopes" type="checkbox" :value="scope.value" class="mt-1" />
            <span>
              <span class="font-semibold text-ink-1">{{ scope.label }}</span>
              <span class="block text-xs text-ink-3">{{ scope.hint }}</span>
            </span>
          </label>
          <p class="text-[11px] text-ink-3 mt-1">
            Applies to new connections. Existing connections keep what the user shared.
          </p>
          <label class="block mt-3">
            <span class="block text-xs font-bold text-ink-2 mb-1">Contact email</span>
            <input
              v-model="contactEmail"
              type="email"
              class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <div class="flex justify-end mt-3">
            <button
              type="button"
              class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
              :disabled="!dirty || !scopes.length || busy"
              @click="save"
            >
              Save
            </button>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between mb-3">
        <h2 class="font-display text-lg font-bold text-navy-1">Access log</h2>
        <select v-model="action" class="bg-white border border-line rounded-btn px-3 py-2 text-sm">
          <option value="">All actions</option>
          <option v-for="(label, key) in ACTION_LABEL" :key="key" :value="key">{{ label }}</option>
        </select>
      </div>
      <div class="bg-white border border-line rounded-card overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">Action</th>
              <th class="text-left px-4 py-2.5">User</th>
              <th class="text-left px-4 py-2.5">When</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="e in entries" :key="e.id" class="hover:bg-warm/40">
              <td class="px-4 py-2.5 font-semibold text-ink-1">
                {{ ACTION_LABEL[e.action] ?? e.action }}
              </td>
              <td class="px-4 py-2.5">
                <RouterLink
                  :to="`/admin/users/${e.userId}`"
                  class="text-[11px] font-mono text-teal"
                >
                  {{ e.userId }}
                </RouterLink>
              </td>
              <td class="px-4 py-2.5 text-xs text-ink-3">
                {{ new Date(e.createdAt).toLocaleString() }}
              </td>
            </tr>
            <tr v-if="!entries.length && !logLoading">
              <td colspan="3" class="px-4 py-6 text-center text-ink-3">No activity yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination
        v-model:page="page"
        :page-count="pageCount"
        :total="total"
        :page-size="pageSize"
        :disabled="fetching"
      />
    </template>

    <ConfirmSheet
      :model-value="confirmingStatus"
      :title="partner?.status === 'active' ? 'Suspend this partner?' : 'Restore this partner?'"
      :body="
        partner?.status === 'active'
          ? 'Every call from this partner is refused until it is restored. Users stay connected.'
          : 'The partner can call the API again with its current secret.'
      "
      :confirm-label="partner?.status === 'active' ? 'Suspend' : 'Restore'"
      :variant="partner?.status === 'active' ? 'danger' : 'default'"
      @update:model-value="confirmingStatus = false"
      @confirm="toggleStatus"
      @cancel="confirmingStatus = false"
    />

    <ConfirmSheet
      :model-value="confirmingRotate"
      title="Rotate the secret?"
      body="The current secret stops working at once. The partner can't call the API until it switches to the new one."
      confirm-label="Rotate"
      variant="danger"
      @update:model-value="confirmingRotate = false"
      @confirm="rotate"
      @cancel="confirmingRotate = false"
    />

    <AdminPartnerCredentials
      :credentials="rotated"
      :partner-name="partner?.name"
      @close="rotated = null"
    />
  </section>
</template>

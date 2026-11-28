<script setup lang="ts">
// Measurement API partners: shops that size linked users from their
// measurements. Partners never self-register, so this page is where they are
// created and handed their credentials.
import { computed, ref } from 'vue';
import { usePagination } from '@/services/alova';
import {
  PARTNER_SCOPES,
  partnersApi,
  type CreatePartnerInput,
  type Partner,
  type PartnerCredentials,
  type PartnerStatus,
} from '@/services/api/partners';
import AdminModal from '@/components/admin/AdminModal.vue';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import AdminPartnerCredentials from '@/components/admin/AdminPartnerCredentials.vue';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const ui = useUiStore();

const status = ref<PartnerStatus | ''>('');
const FILTERS: { value: PartnerStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
];

const {
  data: partners,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    partnersApi.list({ page, perPage: pageSize, status: status.value || undefined }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    initialPageSize: 25,
    watchingStates: [status],
  },
);

const blank = (): CreatePartnerInput & { slugTouched: boolean } => ({
  name: '',
  slug: '',
  allowedScopes: ['sizes'],
  contactEmail: '',
  slugTouched: false,
});
const form = ref(blank());
const showForm = ref(false);
const creating = ref(false);
const issued = ref<{ name: string; credentials: PartnerCredentials } | null>(null);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function onName(): void {
  if (!form.value.slugTouched) form.value.slug = slugify(form.value.name);
}

const canCreate = computed(
  () =>
    form.value.name.trim().length > 1 &&
    /^[a-z0-9-]+$/.test(form.value.slug) &&
    form.value.allowedScopes.length > 0 &&
    (!form.value.contactEmail || /.+@.+\..+/.test(form.value.contactEmail)),
);

async function create(): Promise<void> {
  if (!canCreate.value || creating.value) return;

  creating.value = true;
  try {
    const { partner, credentials } = await partnersApi.create({
      name: form.value.name.trim(),
      slug: form.value.slug,
      allowedScopes: form.value.allowedScopes,
      ...(form.value.contactEmail ? { contactEmail: form.value.contactEmail.trim() } : {}),
    });

    showForm.value = false;
    form.value = blank();
    issued.value = { name: partner.name, credentials };
    reload();
  } catch (err) {
    toastUserError(ui, err, "Couldn't create that partner.", 'admin:partner-create');
  } finally {
    creating.value = false;
  }
}

function scopeLabel(partner: Partner): string {
  return PARTNER_SCOPES.filter((scope) => partner.allowedScopes.includes(scope.value))
    .map((scope) => scope.label)
    .join(', ');
}
</script>

<template>
  <section class="px-8 py-6">
    <div class="flex items-start justify-between mb-4">
      <div>
        <h1 class="font-display text-2xl font-bold text-navy-1 mb-1">Partners</h1>
        <p class="text-sm text-ink-3">
          Shops that size users through the measurement API, once a user connects them.
        </p>
      </div>
      <button
        type="button"
        class="px-3.5 py-1.5 rounded-full text-sm font-bold bg-navy-1 text-white"
        @click="showForm = true"
      >
        Add partner
      </button>
    </div>

    <div class="flex gap-2 mb-4">
      <button
        v-for="f in FILTERS"
        :key="f.value"
        type="button"
        :class="[
          'px-3 py-1.5 rounded-full text-xs font-bold border',
          status === f.value
            ? 'bg-navy-1 text-white border-navy-1'
            : 'bg-white text-ink-2 border-line',
        ]"
        @click="status = f.value"
      >
        {{ f.label }}
      </button>
    </div>

    <div class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Partner</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="text-left px-4 py-2.5">Can receive</th>
            <th class="text-left px-4 py-2.5">Client ID</th>
            <th class="text-left px-4 py-2.5">Added</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="p in partners"
            :key="p.id"
            class="hover:bg-warm/40 cursor-pointer"
            @click="$router.push(`/admin/partners/${p.id}`)"
          >
            <td class="px-4 py-2.5">
              <div class="font-bold text-navy-1">{{ p.name }}</div>
              <div class="text-xs text-ink-3">{{ p.contactEmail ?? p.slug }}</div>
            </td>
            <td class="px-4 py-2.5">
              <span
                :class="[
                  'text-[11px] font-bold px-2 py-1 rounded-btn',
                  p.status === 'active' ? 'text-cui-ok bg-cui-ok/10' : 'text-cui-err bg-cui-err/10',
                ]"
              >
                {{ p.status === 'active' ? 'Active' : 'Suspended' }}
              </span>
            </td>
            <td class="px-4 py-2.5">{{ scopeLabel(p) }}</td>
            <td class="px-4 py-2.5 text-[11px] font-mono text-ink-3">{{ p.clientId }}</td>
            <td class="px-4 py-2.5 text-xs text-ink-3">
              {{ new Date(p.createdAt).toLocaleDateString() }}
            </td>
          </tr>
          <tr v-if="!partners.length && !loading">
            <td colspan="5" class="px-4 py-6 text-center text-ink-3">
              No partners yet. Add one to let a shop connect.
            </td>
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

    <AdminModal v-model="showForm" title="Add partner">
      <div class="grid gap-3">
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Name</span>
          <input
            v-model="form.name"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
            placeholder="Jumia"
            @input="onName"
          />
        </label>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Slug</span>
          <input
            v-model="form.slug"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm font-mono"
            placeholder="jumia"
            @input="form.slugTouched = true"
          />
          <span class="block text-[11px] text-ink-3 mt-1"
            >Lowercase letters, numbers and dashes.</span
          >
        </label>
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1">Contact email (optional)</span>
          <input
            v-model="form.contactEmail"
            type="email"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
            placeholder="partnerships@example.com"
          />
        </label>
        <fieldset>
          <legend class="block text-xs font-bold text-ink-2 mb-1">Can receive</legend>
          <label
            v-for="scope in PARTNER_SCOPES"
            :key="scope.value"
            class="flex items-start gap-2 text-sm py-1"
          >
            <input v-model="form.allowedScopes" type="checkbox" :value="scope.value" class="mt-1" />
            <span>
              <span class="font-semibold text-ink-1">{{ scope.label }}</span>
              <span class="block text-xs text-ink-3">{{ scope.hint }}</span>
            </span>
          </label>
        </fieldset>
      </div>
      <div class="flex justify-end gap-2 mt-4">
        <button class="text-sm font-bold text-ink-3 px-3 py-2" @click="showForm = false">
          Cancel
        </button>
        <button
          :disabled="!canCreate || creating"
          class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
          @click="create"
        >
          {{ creating ? 'Creating…' : 'Create partner' }}
        </button>
      </div>
    </AdminModal>

    <AdminPartnerCredentials
      :credentials="issued?.credentials ?? null"
      :partner-name="issued?.name"
      @close="issued = null"
    />
  </section>
</template>

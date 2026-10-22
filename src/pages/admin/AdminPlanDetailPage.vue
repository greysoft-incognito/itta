<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import {
  adminApi,
  ADMIN_COMMISSION_KINDS,
  bpsToPercent,
  percentToBps,
  type AdminCommissionBps,
  type AdminCommissionKind,
  type AdminFeatureCatalogEntry,
  type AdminPlanAudience,
  type AdminPlanFeature,
  type AdminPlanInput,
} from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;
const isNew = computed(() => id === 'new');

// Number inputs bound with v-model.number yield '' when cleared; '' means
// "not set" (unlimited quota, not sold yearly, use the global commission).
type OptionalNumber = number | '';

type FeatureRow = Omit<AdminPlanFeature, 'id' | 'quota'> & { quota: OptionalNumber | null };

// The assignable feature-key vocabulary, served by the API (never hard-coded).
const { data: catalog } = useRequest(() => adminApi.featureCatalog(), {
  immediate: true,
  initialData: [],
});

// Keys that already existed when the plan loaded, their key is locked (only new
// rows pick a key from the dropdown).
const existingKeys = ref(new Set<string>());

function isExistingKey(key: string): boolean {
  return existingKeys.value.has(key);
}

function catalogEntry(key: string): AdminFeatureCatalogEntry | undefined {
  return catalog.value.find((entry) => entry.key === key);
}

// Catalog options for a given row: keys for this plan's audience (or 'any') that
// no other row uses. The row's own key always stays selectable.
function optionsFor(index: number): AdminFeatureCatalogEntry[] {
  const row = form.features[index];
  const usedElsewhere = new Set(form.features.filter((_, i) => i !== index).map((f) => f.key));

  return catalog.value.filter((entry) => {
    if (row && entry.key === row.key) {
      return true;
    }
    if (usedElsewhere.has(entry.key)) {
      return false;
    }

    return entry.audience === 'any' || entry.audience === form.audience;
  });
}

// When a key is chosen for a new row, seed its label/description from the catalog.
function onKeySelect(row: FeatureRow): void {
  const entry = catalogEntry(row.key);
  if (!entry) {
    return;
  }
  if (!row.label) {
    row.label = entry.label;
  }
  if (!row.description) {
    row.description = entry.description;
  }
  if (entry.quota === null) {
    row.quota = null;
  }
}

// Whether to show the quota input, and how to label it, from the catalog's quota kind.
// Unknown keys (not in the catalog) keep a generic quota input.
function showsQuota(row: FeatureRow): boolean {
  const entry = catalogEntry(row.key);

  if (!entry) {
    return true;
  }

  return entry.quota !== null;
}

function quotaLabel(row: FeatureRow): string {
  const entry = catalogEntry(row.key);

  if (entry?.quota === 'level') {
    return 'Level';
  }

  return 'Max (empty = unlimited)';
}

const form = reactive<{
  code: string;
  name: string;
  description: string;
  audience: AdminPlanAudience;
  entitlementPlan: string;
  amount: number;
  annualAmount: OptionalNumber;
  interval: 'monthly' | 'quarterly' | 'yearly';
  billingEnabled: boolean;
  isDefault: boolean;
  rank: number;
  commission: Record<AdminCommissionKind, OptionalNumber>;
  status: 'active' | 'inactive';
  sortOrder: number;
  features: FeatureRow[];
}>({
  code: '',
  name: '',
  description: '',
  audience: 'client',
  entitlementPlan: '',
  amount: 0,
  annualAmount: '',
  interval: 'monthly',
  billingEnabled: false,
  isDefault: false,
  rank: 0,
  commission: { sew_job: '', marketplace: '', fabric: '', rental: '' },
  status: 'active',
  sortOrder: 0,
  features: [],
});

const { data: plan, loading } = useRequest(() => adminApi.plan(id), {
  immediate: !isNew.value,
});

watch(plan, (value) => {
  if (!value) {
    return;
  }
  form.code = value.code;
  form.name = value.name;
  form.description = value.description ?? '';
  form.audience = value.audience;
  form.entitlementPlan = value.entitlementPlan ?? '';
  form.amount = value.amount;
  form.annualAmount = value.annualAmount ?? '';
  form.interval = value.interval;
  form.billingEnabled = value.billingEnabled;
  form.isDefault = value.isDefault;
  form.rank = value.rank;
  for (const { kind } of ADMIN_COMMISSION_KINDS) {
    const bps = value.commissionBps?.[kind];
    form.commission[kind] = bps === undefined || bps === null ? '' : bpsToPercent(bps);
  }
  form.status = value.status;
  form.sortOrder = value.sortOrder;
  form.features = value.features.map((f) => ({
    key: f.key,
    label: f.label,
    description: f.description ?? null,
    included: f.included,
    quota: f.quota,
    sortOrder: f.sortOrder,
  }));
  existingKeys.value = new Set(value.features.map((f) => f.key));
});

function optionalNumber(value: OptionalNumber | null): number | null {
  if (value === null || value === '') {
    return null;
  }

  return Number(value);
}

// Only kinds with a value are sent (as bps); none set → null (all global defaults).
function commissionPayload(): AdminCommissionBps | null {
  const result: AdminCommissionBps = {};
  let hasAny = false;

  for (const { kind } of ADMIN_COMMISSION_KINDS) {
    const percent = optionalNumber(form.commission[kind]);
    if (percent === null) {
      continue;
    }
    result[kind] = percentToBps(percent);
    hasAny = true;
  }

  return hasAny ? result : null;
}

function featuresPayload(): NonNullable<AdminPlanInput['features']> {
  return form.features
    .filter((f) => f.key && f.label)
    .map((f, i) => {
      const quota = showsQuota(f) ? optionalNumber(f.quota) : null;

      return {
        key: f.key,
        label: f.label,
        description: f.description || null,
        included: f.included,
        quota,
        sortOrder: i,
      };
    });
}

function payload(): AdminPlanInput {
  const entitlementPlan = form.entitlementPlan.trim() || form.code;

  return {
    ...(isNew.value ? { code: form.code } : {}),
    name: form.name,
    description: form.description || null,
    audience: form.audience,
    entitlementPlan,
    amount: Number(form.amount),
    annualAmount: optionalNumber(form.annualAmount),
    interval: form.interval,
    billingEnabled: form.billingEnabled,
    isDefault: form.isDefault,
    rank: Number(form.rank),
    commissionBps: commissionPayload(),
    status: form.status,
    sortOrder: Number(form.sortOrder),
    features: featuresPayload(),
  };
}

const { run: create, loading: creating } = useAdminAction(
  () => adminApi.createPlan(payload()),
  'Plan created',
  () => router.push('/admin/plans'),
);

const { run: update, loading: updating } = useAdminAction(
  () => adminApi.updatePlan(id, payload()),
  'Plan updated',
  () => router.push('/admin/plans'),
);

const { run: remove } = useAdminAction(
  () => adminApi.deletePlan(id),
  'Plan deleted',
  () => router.push('/admin/plans'),
);

const saving = computed(() => creating.value || updating.value);

function save(): void {
  if (isNew.value) {
    create();
  } else {
    update();
  }
}

function addFeature(): void {
  form.features.push({
    key: '',
    label: '',
    description: null,
    included: true,
    quota: null,
    sortOrder: form.features.length,
  });
}

function removeFeature(index: number): void {
  form.features.splice(index, 1);
}

// Last native confirm() in the app. Admin runs on desktop where window.confirm
// still works, but it bypasses the design system and can't show what is being
// deleted — which matters most on a destructive admin action.
const showDeleteConfirm = ref(false);

function confirmDelete(): void {
  showDeleteConfirm.value = true;
}

function doDelete(): void {
  showDeleteConfirm.value = false;
  remove();
}
</script>

<template>
  <section class="px-8 py-6 max-w-3xl mx-auto">
    <div v-if="loading && !isNew" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else>
      <AdminPageHeader :title="isNew ? 'New plan' : form.name || 'Plan'" back="/admin/plans">
        <template #actions>
          <button
            v-if="!isNew"
            class="text-sm font-bold text-coral px-3 py-2"
            @click="confirmDelete"
          >
            Delete
          </button>
          <button
            class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
            :disabled="saving"
            @click="save"
          >
            {{ isNew ? 'Create plan' : 'Save changes' }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="bg-white border border-line rounded-card p-5 grid gap-4">
        <div class="grid grid-cols-2 gap-4">
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider">Code</span>
            <input
              v-model="form.code"
              :disabled="!isNew"
              placeholder="tailor_plus"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm font-mono disabled:bg-warm disabled:text-ink-3"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider">Name</span>
            <input
              v-model="form.name"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
        </div>

        <label class="grid gap-1 text-sm">
          <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider">Description</span>
          <textarea
            v-model="form.description"
            rows="2"
            class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
          />
        </label>

        <div class="grid grid-cols-3 gap-4">
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider">Audience</span>
            <select
              v-model="form.audience"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            >
              <option value="client">Client</option>
              <option value="tailor">Tailor</option>
              <option value="seller">Seller</option>
            </select>
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider"
              >Entitlement</span
            >
            <input
              v-model="form.entitlementPlan"
              :placeholder="form.code || 'Defaults to the code'"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm font-mono"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider">Status</span>
            <select
              v-model="form.status"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
        </div>

        <div class="grid grid-cols-3 gap-4">
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider"
              >Monthly (₦)</span
            >
            <input
              v-model.number="form.amount"
              type="number"
              min="0"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider"
              >Annual (₦)</span
            >
            <input
              v-model.number="form.annualAmount"
              type="number"
              min="0"
              placeholder="Not sold yearly"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider">Interval</span>
            <select
              v-model="form.interval"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
          </label>
        </div>

        <div class="grid grid-cols-3 gap-4">
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider"
              >Rank (higher = better)</span
            >
            <input
              v-model.number="form.rank"
              type="number"
              min="0"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-ink-3 text-xs font-semibold uppercase tracking-wider"
              >Sort order</span
            >
            <input
              v-model.number="form.sortOrder"
              type="number"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div class="grid gap-2 text-sm">
          <label class="flex items-center gap-2">
            <input v-model="form.billingEnabled" type="checkbox" />
            <span class="text-ink-2">
              <template v-if="form.billingEnabled">Billing on — users can buy this plan</template>
              <template v-else>Billing off — listed, granted by the team</template>
            </span>
          </label>
          <label class="flex items-center gap-2">
            <input v-model="form.isDefault" type="checkbox" />
            <span class="text-ink-2">Default (Free) plan for this audience</span>
          </label>
          <p v-if="form.isDefault" class="text-xs text-ink-3 pl-6">
            Saving unsets the default flag on this audience's other plans.
          </p>
        </div>
      </div>

      <!-- Commission -->
      <div class="mt-6">
        <h2 class="font-display text-lg font-bold text-navy-1 mb-1">Commission (%)</h2>
        <p class="text-sm text-ink-3 mb-3">
          Itta's cut of the provider's sale on this plan. Leave a kind empty to use the global
          default.
        </p>
        <div class="bg-white border border-line rounded-card p-5 grid grid-cols-4 gap-4">
          <label v-for="item in ADMIN_COMMISSION_KINDS" :key="item.kind" class="grid gap-1">
            <span class="text-sm text-ink-2">{{ item.label }}</span>
            <input
              v-model.number="form.commission[item.kind]"
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="Default"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
        </div>
      </div>

      <!-- Features -->
      <div class="mt-6">
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-display text-lg font-bold text-navy-1">Features</h2>
          <button class="text-sm font-bold text-navy-1" @click="addFeature">+ Add feature</button>
        </div>

        <div class="grid gap-3">
          <div
            v-for="(feature, i) in form.features"
            :key="i"
            class="bg-white border border-line rounded-card p-3 grid gap-2"
          >
            <div class="grid grid-cols-2 gap-2">
              <!-- Existing feature: key is locked. New feature: pick from the API catalog. -->
              <input
                v-if="isExistingKey(feature.key)"
                :value="feature.key"
                disabled
                class="bg-warm border border-line rounded-btn px-3 py-1.5 text-sm font-mono text-ink-3"
              />
              <select
                v-else
                v-model="feature.key"
                class="bg-white border border-line rounded-btn px-3 py-1.5 text-sm font-mono"
                @change="onKeySelect(feature)"
              >
                <option value="" disabled>Select a feature key…</option>
                <option v-for="entry in optionsFor(i)" :key="entry.key" :value="entry.key">
                  {{ entry.key }}
                </option>
              </select>
              <input
                v-model="feature.label"
                placeholder="Label"
                class="bg-white border border-line rounded-btn px-3 py-1.5 text-sm"
              />
            </div>
            <input
              v-model="feature.description"
              placeholder="Description"
              class="bg-white border border-line rounded-btn px-3 py-1.5 text-sm"
            />
            <div class="flex items-center gap-4 text-sm">
              <label class="flex items-center gap-1.5">
                <input v-model="feature.included" type="checkbox" />
                <span class="text-ink-2">Included</span>
              </label>
              <label v-if="showsQuota(feature)" class="flex items-center gap-1.5">
                <span class="text-ink-3 text-xs">{{ quotaLabel(feature) }}</span>
                <input
                  v-model.number="feature.quota"
                  type="number"
                  min="0"
                  placeholder="∞"
                  class="w-20 bg-white border border-line rounded-btn px-2 py-1 text-sm"
                />
              </label>
              <span
                v-if="catalogEntry(feature.key)"
                :class="[
                  'text-[11px] font-bold px-2 py-0.5 rounded-md',
                  catalogEntry(feature.key)?.enforced
                    ? 'bg-green-100 text-green-700'
                    : 'bg-line text-ink-3',
                ]"
              >
                {{ catalogEntry(feature.key)?.enforced ? 'Enforced' : 'Service benefit' }}
              </span>
              <button class="ml-auto text-xs font-bold text-coral" @click="removeFeature(i)">
                Remove
              </button>
            </div>
          </div>
          <div v-if="!form.features.length" class="text-sm text-ink-3">
            No features. Add one to gate capabilities.
          </div>
        </div>
      </div>
    </template>
  </section>

  <ConfirmSheet
    v-model="showDeleteConfirm"
    title="Delete this plan?"
    :body="`${form.name || 'This plan'} will be removed. Subscribers on it are not migrated automatically. This cannot be undone.`"
    confirm-label="Delete plan"
    variant="danger"
    @confirm="doDelete"
    @cancel="showDeleteConfirm = false"
  />
</template>

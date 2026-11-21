<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest, usePagination } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi, type AdminAccount, type KycTier } from '@/services/api/admin';
import { subscriptionsApi, type Plan } from '@/services/api/subscriptions';
import { useAdminStore } from '@/stores/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import AdminSuspendSheet from '@/components/admin/AdminSuspendSheet.vue';
import { useUiStore } from '@/stores/ui';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { formatNaira } from '@/utils/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminAvatar from '@/components/admin/AdminAvatar.vue';

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;

const { data: user, loading, send } = useRequest(() => adminApi.user(id), { immediate: true });

// The user's listings can be many, paginate + infinite-scroll inside the panel.
const {
  data: listings,
  page: listingsPage,
  total: listingsTotal,
  isLastPage: listingsDone,
  fetching: listingsFetching,
} = usePagination((page, pageSize) => adminApi.userListings(id, { page, perPage: pageSize }), {
  data: (r) => r.data,
  total: (r) => r.meta.total,
  append: true,
  initialPageSize: 15,
});
const canLoadMore = computed(() => !listingsDone.value && !listingsFetching.value);
const { sentinel } = useInfiniteScroll(() => listingsPage.value++, canLoadMore);

async function reload(): Promise<void> {
  await invalidateCache(adminApi.user(id));
  await send();
}

const suspended = computed(() => !!user.value?.suspendedAt);

// Suspension reason was hardcoded to 'Admin action'. Uses the SHARED sheet
// so this page and the users list can't drift apart on copy or validation.
const showSuspendConfirm = ref(false);
const suspendReason = ref('');

function doSuspend(reason: string): void {
  suspendReason.value = reason;
  showSuspendConfirm.value = false;
  suspend(undefined);
}

// Confirmations for the remaining destructive actions on this page. All
// three fired straight from their buttons.
const showLogoutConfirm = ref(false);
const showRevokeCuratorConfirm = ref(false);
const pendingRevokeManaged = ref<string | null>(null);

function doLogout(): void {
  showLogoutConfirm.value = false;
  logout(undefined);
}
function doRevokeCurator(): void {
  showRevokeCuratorConfirm.value = false;
  revokeCurator(undefined);
}
function doRevokeManaged(): void {
  const pid = pendingRevokeManaged.value;
  pendingRevokeManaged.value = null;
  if (pid) revokeManaged(pid);
}

const { run: suspend } = useAdminAction(
  () => adminApi.suspendUser(id, suspendReason.value.trim()),
  'Account suspended',
  reload,
);
const { run: reactivate } = useAdminAction(
  () => adminApi.reactivateUser(id),
  'Account reactivated',
  reload,
);
const { run: logout } = useAdminAction(() => adminApi.forceLogout(id), 'Sessions revoked', reload);

// ── Curator + profile-management grants (Phase 15D) ──
const ui = useUiStore();
const MANAGER_SCOPES = ['catalog', 'orders', 'inbox', 'payouts'] as const;

const { data: managed, send: sendManaged } = useRequest(() => adminApi.managedProfiles(id), {
  immediate: true,
  initialData: [],
});
async function reloadManaged(): Promise<void> {
  await invalidateCache(adminApi.managedProfiles(id));
  await sendManaged();
}
async function reloadAll(): Promise<void> {
  await reload();
  await reloadManaged();
}

const { run: grantCurator } = useAdminAction(
  () => adminApi.grantCurator(id),
  'Curator provisioned',
  reloadAll,
);
const { run: revokeCurator } = useAdminAction(
  () => adminApi.revokeCurator(id),
  'Curator revoked',
  reloadAll,
);

const assignForm = reactive({ profileId: '', scope: ['catalog', 'orders', 'inbox'] as string[] });
function toggleScope(s: string): void {
  const i = assignForm.scope.indexOf(s);
  if (i === -1) assignForm.scope.push(s);
  else assignForm.scope.splice(i, 1);
}
const { run: assignProfile } = useAdminAction(
  () =>
    adminApi.assignManagedProfile(id, {
      profileType: 'TailorProfile',
      profileId: assignForm.profileId.trim(),
      scope: [...assignForm.scope],
    }),
  'Profile assigned',
  async () => {
    assignForm.profileId = '';
    assignForm.scope = ['catalog', 'orders', 'inbox'];
    await reloadManaged();
  },
);
const { run: revokeManaged } = useAdminAction(
  (profileId: string) => adminApi.revokeManagedProfile(id, profileId),
  'Assignment revoked',
  reloadManaged,
);

// ── Plans ──
// Admins with entitlements.manage give a user any active paid plan (including
// ones sold with billing off), optionally until a date, and revoke it.
const admin = useAdminStore();
const canManagePlans = admin.can('entitlements.manage');

const { data: plans } = useRequest(() => subscriptionsApi.plans(), {
  immediate: canManagePlans,
  initialData: [] as Plan[],
});
const grantablePlans = computed(() =>
  plans.value
    .filter((plan) => !plan.isDefault && plan.status === 'active')
    .sort((a, b) => a.audience.localeCompare(b.audience) || a.rank - b.rank),
);

const planForm = reactive({ plan: '', expiresOn: '' });

const { run: grantPlan, loading: grantingPlan } = useAdminAction(
  () =>
    adminApi.grantPlan(
      id,
      planForm.plan,
      // End of the chosen day, so "until the 31st" includes the 31st.
      planForm.expiresOn ? new Date(`${planForm.expiresOn}T23:59:59`).toISOString() : null,
    ),
  'Plan assigned',
  async () => {
    planForm.plan = '';
    planForm.expiresOn = '';
    await reload();
  },
);

const pendingRevokePlan = ref<{ plan: string; planName: string } | null>(null);

const { run: revokePlan } = useAdminAction(
  (plan: string) => adminApi.revokePlan(id, plan),
  'Plan revoked',
  reload,
);

function doRevokePlan(): void {
  const pending = pendingRevokePlan.value;
  pendingRevokePlan.value = null;
  if (pending) revokePlan(pending.plan);
}

// ── KYC level ──
// Reviewers set a profile's tier directly (Tier 2 also clears Tier 1 gates).
const canSetKyc = admin.can('kyc.review');

const KYC_TIERS: Array<{ value: KycTier; label: string }> = [
  { value: 0, label: 'Tier 0 · unverified' },
  { value: 1, label: 'Tier 1 · identity' },
  { value: 2, label: 'Tier 2 · full' },
];

const { run: setKycTier, loading: settingKyc } = useAdminAction(
  (account: AdminAccount, tier: KycTier) => adminApi.setKycTier(id, account.type, tier),
  'KYC level updated',
  reload,
);

function onKycChange(account: AdminAccount, event: Event): void {
  const select = event.target as HTMLSelectElement;
  const tier = Number(select.value) as KycTier;

  // Show the saved tier until the reload confirms the change (or it fails).
  select.value = String(account.kycTier);

  if (tier !== account.kycTier) setKycTier(account, tier);
}

async function copyCode(code: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(code);
    ui.toast('Curation code copied', 'success');
  } catch {
    ui.toast('Copy failed', 'error');
  }
}

function fmt(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString() : '-';
}
function date(iso: string): string {
  return new Date(iso).toLocaleDateString();
}
</script>

<template>
  <section class="px-8 py-6 max-w-4xl mx-auto">
    <div v-if="loading && !user" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="user">
      <AdminPageHeader :title="user.name" :sub="user.email" back="/admin/users">
        <template #actions>
          <button
            v-if="!suspended"
            class="inline-flex items-center gap-1.5 bg-coral-light text-coral text-sm font-bold px-3 py-2 rounded-btn hover:bg-coral/20"
            @click="((suspendReason = ''), (showSuspendConfirm = true))"
          >
            <i class="ri-forbid-2-line" /> Suspend
          </button>
          <button
            v-else
            class="inline-flex items-center gap-1.5 bg-teal-light text-teal text-sm font-bold px-3 py-2 rounded-btn hover:bg-teal/20"
            @click="reactivate(undefined)"
          >
            <i class="ri-check-line" /> Reactivate
          </button>
          <button
            class="inline-flex items-center gap-1.5 border border-line bg-white text-ink-2 text-sm font-bold px-3 py-2 rounded-btn hover:bg-warm"
            @click="showLogoutConfirm = true"
          >
            <i class="ri-logout-circle-line" /> Log out
          </button>
        </template>
      </AdminPageHeader>

      <!-- Identity banner -->
      <div class="flex items-center gap-4 bg-white border border-line rounded-card p-4 mb-4">
        <AdminAvatar :name="user.name" :src="user.avatarUrl" :size="64" />
        <div class="min-w-0">
          <div class="font-display text-xl font-bold text-navy-1">{{ user.name }}</div>
          <div class="text-sm text-ink-3">{{ user.email }}</div>
          <div class="text-[11px] text-ink-3 mt-1 capitalize">Primary role: {{ user.role }}</div>
        </div>
      </div>

      <div
        v-if="suspended"
        class="bg-coral-light border border-coral/30 rounded-card px-4 py-3 mb-4"
      >
        <div class="font-semibold text-coral text-sm">Account suspended</div>
        <div class="text-xs text-ink-2 mt-0.5">
          {{ user.suspensionReason || 'No reason recorded.' }}
        </div>
      </div>

      <!-- Accounts (multi-account: client + tailor) -->
      <div class="bg-white border border-line rounded-card p-4 mb-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Accounts <span class="text-ink-3/60">({{ user.accounts.length }})</span>
        </div>
        <div v-if="!user.accounts.length" class="text-sm text-ink-3">No profiles.</div>
        <div v-else class="grid grid-cols-2 gap-3">
          <div
            v-for="a in user.accounts"
            :key="a.id"
            class="flex items-center gap-3 border border-line rounded-xl p-3"
          >
            <AdminAvatar :name="user.name" :src="a.avatarUrl" :size="40" />
            <div class="min-w-0">
              <div class="font-semibold text-ink-1 capitalize flex items-center gap-1.5">
                <i
                  :class="
                    a.type === 'tailor'
                      ? 'ri-scissors-cut-line'
                      : a.type === 'seller'
                        ? 'ri-store-2-line'
                        : 'ri-user-line'
                  "
                />
                {{ a.type }}
              </div>
              <div v-if="a.type === 'seller' && a.businessName" class="text-[11px] text-ink-3">
                {{ a.businessName }}
              </div>
              <div v-if="a.type === 'tailor'" class="text-[11px] text-ink-3">
                ★ {{ (a.rating ?? 0).toFixed(1)
                }}<span v-if="a.specialisms?.length"> · {{ a.specialisms.join(', ') }}</span>
              </div>
              <div class="text-[10px] font-mono text-ink-3/70 truncate">{{ a.id }}</div>
              <select
                v-if="canSetKyc && a.kycTier !== undefined"
                class="mt-1.5 h-7 border border-line rounded-btn px-1.5 text-xs bg-white disabled:opacity-50"
                :value="a.kycTier"
                :disabled="settingKyc"
                aria-label="KYC level"
                @change="onKycChange(a, $event)"
              >
                <option v-for="t in KYC_TIERS" :key="t.value" :value="t.value">
                  {{ t.label }}
                </option>
              </select>
              <div v-else-if="a.kycTier !== undefined" class="text-[11px] text-ink-3 mt-1">
                KYC tier {{ a.kycTier }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Curator & profile-management grants (Phase 15D) -->
      <div class="bg-white border border-line rounded-card p-4 mb-4">
        <div class="flex items-center justify-between mb-3">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider">
            Curator
            <span v-if="user.isCurator" class="text-ink-3/60">· manages {{ managed.length }}</span>
          </div>
          <button
            v-if="!user.isCurator"
            class="inline-flex items-center gap-1.5 bg-navy-1 text-white text-sm font-bold px-3 py-2 rounded-btn hover:bg-navy-1/90"
            @click="grantCurator(undefined)"
          >
            <i class="ri-vip-crown-line" /> Provision as curator
          </button>
          <button
            v-else
            class="inline-flex items-center gap-1.5 border border-line bg-white text-ink-2 text-sm font-bold px-3 py-2 rounded-btn hover:bg-warm"
            @click="showRevokeCuratorConfirm = true"
          >
            <i class="ri-close-line" /> Revoke curator
          </button>
        </div>

        <div v-if="!user.isCurator" class="text-sm text-ink-3">
          Not a curator. Provisioning mints a curation code and lets them manage many tailor
          profiles.
        </div>

        <template v-else>
          <!-- Shareable delegation code -->
          <div
            class="flex items-center gap-2 bg-warm/50 border border-line rounded-xl px-3 py-2 mb-3"
          >
            <span class="text-[11px] font-bold text-ink-3 uppercase tracking-wider">Code</span>
            <span class="font-mono text-sm text-ink-1">{{ user.curationCode || '-' }}</span>
            <button
              v-if="user.curationCode"
              class="ml-auto text-ink-3 hover:text-navy-1"
              title="Copy"
              @click="copyCode(user.curationCode)"
            >
              <i class="ri-file-copy-line" />
            </button>
          </div>

          <!-- Currently managed profiles -->
          <div v-if="!managed.length" class="text-sm text-ink-3 mb-3">No assigned profiles.</div>
          <ul v-else class="grid gap-2 mb-3">
            <li
              v-for="m in managed"
              :key="m.id"
              class="flex items-center gap-3 border border-line rounded-xl p-3 text-sm"
            >
              <div class="min-w-0 flex-1">
                <div class="font-semibold text-ink-1 capitalize">
                  {{ m.profileType.replace('Profile', '') }}
                  <span v-if="m.owner" class="text-ink-3 font-normal">· {{ m.owner.name }}</span>
                </div>
                <div class="text-[11px] text-ink-3">
                  {{ m.grantedBy }} · {{ m.scope.join(', ') || 'no scope' }}
                </div>
                <div class="text-[10px] font-mono text-ink-3/70 truncate">{{ m.profileId }}</div>
              </div>
              <button
                class="text-coral hover:text-coral/80 shrink-0"
                title="Revoke"
                @click="pendingRevokeManaged = m.profileId"
              >
                <i class="ri-delete-bin-line" />
              </button>
            </li>
          </ul>

          <!-- Assign a profile -->
          <div class="border-t border-line pt-3">
            <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-2">
              Assign a tailor profile
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <input
                v-model="assignForm.profileId"
                type="text"
                placeholder="Tailor profile id"
                class="flex-1 min-w-48 border border-line rounded-btn px-3 py-2 text-sm font-mono"
              />
              <label
                v-for="s in MANAGER_SCOPES"
                :key="s"
                class="inline-flex items-center gap-1 text-[11px] text-ink-2 capitalize cursor-pointer"
              >
                <input
                  type="checkbox"
                  :checked="assignForm.scope.includes(s)"
                  @change="toggleScope(s)"
                />
                {{ s }}
              </label>
              <button
                class="inline-flex items-center gap-1.5 bg-navy-1 text-white text-sm font-bold px-3 py-2 rounded-btn hover:bg-navy-1/90 disabled:opacity-50"
                :disabled="!assignForm.profileId.trim()"
                @click="assignProfile(undefined)"
              >
                <i class="ri-add-line" /> Assign
              </button>
            </div>
          </div>
        </template>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Account</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">User id</dt>
              <dd class="font-mono text-[11px] text-ink-2">{{ user.id }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Phone</dt>
              <dd>{{ user.phone || '-' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Joined</dt>
              <dd>{{ fmt(user.createdAt) }}</dd>
            </div>
          </dl>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            Verification
          </div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Email verified</dt>
              <dd>{{ fmt(user.emailVerifiedAt) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Phone verified</dt>
              <dd>{{ fmt(user.phoneVerifiedAt) }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <!-- Plans (entitlements) -->
      <div class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Plans</div>
        <div v-if="!user.entitlements.length" class="text-sm text-ink-3">
          On the free plan for every role.
        </div>
        <ul v-else class="grid gap-2">
          <li
            v-for="e in user.entitlements"
            :key="e.id"
            class="flex items-center gap-3 text-sm border-b border-line last:border-0 pb-2 last:pb-0"
          >
            <div class="min-w-0 flex-1">
              <span class="font-semibold">{{ e.planName }}</span>
              <span class="text-ink-3 capitalize"> · {{ e.audience }}</span>
              <div class="text-[11px] text-ink-3">
                {{ e.active ? 'Active' : e.status === 'revoked' ? 'Revoked' : 'Ended' }}
                <span v-if="e.source"> · via {{ e.source }}</span>
                <span v-if="e.activatedAt"> · since {{ fmt(e.activatedAt) }}</span>
                <span v-if="e.expiresAt"> · until {{ fmt(e.expiresAt) }}</span>
              </div>
            </div>
            <button
              v-if="canManagePlans && e.active"
              class="text-xs font-bold text-coral px-2"
              @click="pendingRevokePlan = { plan: e.plan, planName: e.planName }"
            >
              Revoke
            </button>
          </li>
        </ul>

        <form
          v-if="canManagePlans"
          class="flex flex-wrap items-end gap-3 mt-4 pt-4 border-t border-line"
          @submit.prevent="grantPlan()"
        >
          <label class="grid gap-1 text-xs font-semibold text-ink-2">
            Assign a plan
            <select
              v-model="planForm.plan"
              class="h-9 min-w-56 border border-line rounded-btn px-2 text-sm bg-white"
              required
            >
              <option value="" disabled>Choose a plan…</option>
              <option v-for="p in grantablePlans" :key="p.id" :value="p.entitlementPlan">
                {{ p.name }} ({{ p.audience }}){{ p.billingEnabled ? '' : ' · free during launch' }}
              </option>
            </select>
          </label>
          <label class="grid gap-1 text-xs font-semibold text-ink-2">
            Until (optional)
            <input
              v-model="planForm.expiresOn"
              type="date"
              class="h-9 border border-line rounded-btn px-2 text-sm"
            />
          </label>
          <button
            type="submit"
            class="h-9 px-4 rounded-btn bg-navy-1 text-white text-sm font-bold disabled:opacity-50"
            :disabled="!planForm.plan || grantingPlan"
          >
            Assign
          </button>
        </form>
      </div>

      <!-- Associated content -->
      <div class="grid grid-cols-3 gap-4 mt-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            <i class="ri-store-2-line" /> Listings
            <span class="text-ink-3/60">({{ listingsTotal ?? 0 }})</span>
          </div>
          <div v-if="!listings.length && !listingsFetching" class="text-sm text-ink-3">None.</div>
          <!-- Scrolls within its own container; infinite-loads more as you reach the end. -->
          <div v-else class="max-h-64 overflow-y-auto -mx-1 px-1">
            <ul class="grid gap-1.5">
              <li
                v-for="l in listings"
                :key="l.id"
                class="flex items-center justify-between text-sm cursor-pointer hover:text-navy-1"
                @click="router.push(`/admin/listings/${l.id}`)"
              >
                <span class="truncate">{{ l.name }}</span>
                <span class="text-ink-3 shrink-0 ml-2">{{ formatNaira(l.price) }}</span>
              </li>
            </ul>
            <div ref="sentinel" class="h-2" />
            <div v-if="listingsFetching" class="text-center text-[11px] text-ink-3 py-1">
              Loading…
            </div>
          </div>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            <i class="ri-customer-service-2-line" /> Support
            <span class="text-ink-3/60">({{ user.supportTickets.length }})</span>
          </div>
          <div v-if="!user.supportTickets.length" class="text-sm text-ink-3">None.</div>
          <ul v-else class="grid gap-1.5">
            <li
              v-for="t in user.supportTickets"
              :key="t.id"
              class="text-sm cursor-pointer hover:text-navy-1"
              @click="router.push(`/admin/support/${t.id}`)"
            >
              <div class="flex items-center justify-between">
                <span class="truncate">{{ t.subject || t.kind }}</span>
                <span class="text-[11px] text-ink-3 shrink-0 ml-2">{{ t.status }}</span>
              </div>
              <div class="text-[10px] text-ink-3/70">{{ date(t.createdAt) }}</div>
            </li>
          </ul>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            <i class="ri-scales-3-line" /> Disputes
            <span class="text-ink-3/60">({{ user.disputes.length }})</span>
          </div>
          <div v-if="!user.disputes.length" class="text-sm text-ink-3">None.</div>
          <ul v-else class="grid gap-1.5">
            <li
              v-for="d in user.disputes"
              :key="d.id"
              class="text-sm cursor-pointer hover:text-navy-1"
              @click="router.push(`/admin/disputes/${d.id}`)"
            >
              <div class="flex items-center justify-between">
                <span class="truncate">{{ d.category }}</span>
                <span class="text-[11px] text-ink-3 shrink-0 ml-2">{{ d.status }}</span>
              </div>
              <div class="text-[10px] text-ink-3/70">{{ date(d.createdAt) }}</div>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </section>

  <AdminSuspendSheet v-model="showSuspendConfirm" :subject-name="user?.name" @confirm="doSuspend" />

  <ConfirmSheet
    v-model="showLogoutConfirm"
    title="Sign this user out everywhere?"
    body="Every active session ends immediately. They can sign back in — this does not suspend the account."
    confirm-label="Sign out everywhere"
    variant="danger"
    @confirm="doLogout"
    @cancel="showLogoutConfirm = false"
  />

  <ConfirmSheet
    v-model="showRevokeCuratorConfirm"
    title="Revoke curator access?"
    body="They lose the curation surface and can no longer manage the tailor profiles delegated to them. The profiles themselves are unaffected."
    confirm-label="Revoke"
    variant="danger"
    @confirm="doRevokeCurator"
    @cancel="showRevokeCuratorConfirm = false"
  />

  <ConfirmSheet
    :model-value="pendingRevokePlan !== null"
    :title="`Revoke ${pendingRevokePlan?.planName ?? 'this plan'}?`"
    body="The user drops back to their free plan straight away, with its limits and commission. Paid subscriptions aren't refunded here."
    confirm-label="Revoke plan"
    variant="danger"
    @update:model-value="pendingRevokePlan = null"
    @confirm="doRevokePlan"
    @cancel="pendingRevokePlan = null"
  />

  <ConfirmSheet
    :model-value="pendingRevokeManaged !== null"
    title="Revoke this delegation?"
    body="The curator loses access to this tailor profile. The profile and its work are unaffected."
    confirm-label="Revoke"
    variant="danger"
    @update:model-value="pendingRevokeManaged = null"
    @confirm="doRevokeManaged"
    @cancel="pendingRevokeManaged = null"
  />
</template>

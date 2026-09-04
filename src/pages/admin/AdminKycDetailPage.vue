<script setup lang="ts">
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';

const route = useRoute();
const id = route.params.id as string;

const { data: kyc, loading, send } = useRequest(() => adminApi.kyc(id), { immediate: true });

async function reload(): Promise<void> {
  await invalidateCache(adminApi.kyc(id));
  await send();
}

const tier = ref(1);
const reason = ref('');

const { run: approve } = useAdminAction(
  () => adminApi.approveKyc(id, tier.value),
  'KYC approved',
  reload,
);
const { run: reject } = useAdminAction(
  () => adminApi.rejectKyc(id, reason.value.trim()),
  'KYC rejected',
  reload,
);

const showApproveConfirm = ref(false);

function doReject(): void {
  if (reason.value.trim()) reject(undefined);
}

/**
 * Approve fired straight from the button. Granting a verification tier is an
 * identity-trust decision — it unlocks bidding and high-value orders — and a
 * misclick on the wrong record hands that to an unverified person. Name the
 * person and the tier before it happens.
 */
function doApprove(): void {
  showApproveConfirm.value = false;
  approve(undefined);
}

function fmt(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString() : '-';
}
</script>

<template>
  <section class="px-8 py-6 max-w-4xl mx-auto">
    <div v-if="loading && !kyc" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="kyc">
      <AdminPageHeader
        :title="kyc.legalName || 'KYC submission'"
        :sub="`Tier ${kyc.tier} · ${kyc.status}`"
        back="/admin/kyc"
      />

      <div class="grid grid-cols-2 gap-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Identity</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Legal name</dt>
              <dd class="font-semibold">{{ kyc.legalName || '-' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">NIN</dt>
              <dd>
                {{ kyc.nin || '-' }}
                <span v-if="kyc.ninStatus" class="text-ink-3">({{ kyc.ninStatus }})</span>
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">BVN</dt>
              <dd>{{ kyc.bvn || '-' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Phone</dt>
              <dd>{{ kyc.phone || '-' }}</dd>
            </div>
          </dl>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Business</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Address</dt>
              <dd class="text-right">{{ kyc.businessAddress || '-' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">City / State</dt>
              <dd>{{ [kyc.city, kyc.state].filter(Boolean).join(', ') || '-' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Submitted</dt>
              <dd>{{ fmt(kyc.submittedAt) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Verified</dt>
              <dd>{{ fmt(kyc.verifiedAt) }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div v-if="kyc.selfieUrl" class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Selfie</div>
        <img :src="kyc.selfieUrl" alt="KYC selfie" class="max-h-64 rounded-lg border border-line" />
      </div>

      <div
        v-if="kyc.rejectionReason"
        class="bg-coral-light border border-coral/30 rounded-card px-4 py-3 mt-4 text-sm"
      >
        <span class="font-semibold text-coral">Rejected:</span>
        <span class="text-ink-2">{{ kyc.rejectionReason }}</span>
      </div>

      <div class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Decision</div>
        <div class="flex flex-wrap items-end gap-3">
          <label class="block">
            <span class="block text-xs font-bold text-ink-2 mb-1">Approve to tier</span>
            <select
              v-model.number="tier"
              class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
            >
              <option :value="1">Tier 1</option>
              <option :value="2">Tier 2</option>
              <option :value="3">Tier 3</option>
            </select>
          </label>
          <button
            class="inline-flex items-center gap-1.5 bg-teal text-white text-sm font-bold px-4 py-2 rounded-btn"
            @click="showApproveConfirm = true"
          >
            <i class="ri-shield-check-line" /> Approve
          </button>
          <div class="flex-1" />
          <label class="block flex-1 min-w-[200px]">
            <span class="block text-xs font-bold text-ink-2 mb-1">Rejection reason</span>
            <input
              v-model="reason"
              class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm"
            />
          </label>
          <button
            :disabled="!reason.trim()"
            class="inline-flex items-center gap-1.5 bg-coral text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
            @click="doReject"
          >
            <i class="ri-close-line" /> Reject
          </button>
        </div>
      </div>
    </template>
  </section>

    <ConfirmSheet
      v-model="showApproveConfirm"
      title="Approve this verification?"
      :body="`${kyc?.legalName || 'This person'} will be verified at Tier ${tier}, unlocking the features that tier gates. Approve only if the documents above check out.`"
      confirm-label="Approve"
      variant="default"
      @confirm="doApprove"
      @cancel="showApproveConfirm = false"
    />
</template>

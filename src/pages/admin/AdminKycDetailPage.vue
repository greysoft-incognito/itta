<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWatcher } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';

const route = useRoute();
const router = useRouter();
// The record on display; picking another of the person's records swaps it.
const id = computed(() => route.params.id as string);

const {
  data: kyc,
  loading,
  send,
} = useWatcher(() => adminApi.kyc(id.value), [id], { immediate: true });

async function reload(): Promise<void> {
  await invalidateCache(adminApi.kyc(id.value));
  await send();
}

function show(recordId: string): void {
  if (recordId !== id.value) void router.replace('/admin/kyc/' + recordId);
}

// The verification images, fetched fresh from the provider on each view (its links
// expire). The stored selfie link is only a fallback for older demo records.
const images = computed(() => {
  const media = kyc.value?.media;
  const list = [
    { label: 'Selfie', url: media?.selfie ?? kyc.value?.selfieUrl ?? null },
    { label: 'ID front', url: media?.documentFront ?? null },
    { label: 'ID back', url: media?.documentBack ?? null },
    { label: 'Proof of address', url: media?.proofOfAddress ?? null },
  ];

  return list.filter((image): image is { label: string; url: string } => Boolean(image.url));
});

const ROLE_LABEL: Record<string, string> = {
  client: 'Client',
  tailor: 'Tailor',
  seller: 'Seller',
};

const tier = ref(1);
const reason = ref('');

const { run: approve } = useAdminAction(
  () => adminApi.approveKyc(id.value, tier.value),
  'KYC approved',
  reload,
);
const { run: reject } = useAdminAction(
  () => adminApi.rejectKyc(id.value, reason.value.trim()),
  'KYC rejected',
  reload,
);

const showApproveConfirm = ref(false);

// A fresh record starts with a clean decision form.
watch(id, () => {
  tier.value = 1;
  reason.value = '';
});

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

      <!-- The person's records (one per profile); the selected one fills the page. -->
      <div v-if="(kyc.records?.length ?? 0) > 1" class="flex flex-wrap gap-2 mb-4">
        <button
          v-for="record in kyc.records"
          :key="record.id"
          type="button"
          :class="[
            'text-left rounded-card border px-3 py-2 text-sm transition-colors',
            record.id === id
              ? 'border-cui-accent bg-cui-accent/5'
              : 'border-line bg-white hover:bg-warm/40',
          ]"
          @click="show(record.id)"
        >
          <span class="font-semibold">{{ ROLE_LABEL[record.role] ?? record.role }}</span>
          <span class="text-ink-3"> · Tier {{ record.tier }} · {{ record.status }}</span>
          <span
            v-if="record.status === 'pending'"
            class="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-coral align-middle"
          />
        </button>
      </div>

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

      <div v-if="kyc.sessions?.length" class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Verification sessions
        </div>
        <ul class="grid gap-2 text-sm">
          <li
            v-for="session in kyc.sessions"
            :key="session.id"
            class="flex flex-wrap items-center justify-between gap-3"
          >
            <span>
              <span class="font-semibold capitalize">{{ session.step }}</span>
              <span class="text-ink-3"> · {{ session.status.replace('_', ' ') }}</span>
              <span class="text-ink-3"> · {{ fmt(session.createdAt) }}</span>
              <span v-if="session.reason" class="block text-xs text-ink-3">{{
                session.reason
              }}</span>
            </span>
            <a
              v-if="session.providerUrl"
              :href="session.providerUrl"
              target="_blank"
              rel="noopener"
              class="text-xs font-bold text-cui-accent hover:underline"
            >
              Open in {{ session.provider === 'arkyc' ? 'Arkyc' : session.provider }}
            </a>
          </li>
        </ul>
      </div>

      <div v-if="images.length" class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Verification images
        </div>
        <div class="grid grid-cols-2 gap-3">
          <a
            v-for="image in images"
            :key="image.label"
            :href="image.url"
            target="_blank"
            rel="noopener"
            class="block"
          >
            <img
              :src="image.url"
              :alt="image.label"
              class="w-full max-h-64 object-contain rounded-lg border border-line bg-warm/30"
            />
            <span class="block mt-1 text-xs text-ink-3">{{ image.label }}</span>
          </a>
        </div>
      </div>

      <div
        v-if="kyc.rejectionReason"
        class="bg-coral-light border border-coral/30 rounded-card px-4 py-3 mt-4 text-sm"
      >
        <span class="font-semibold text-coral">Rejected:</span>
        <span class="text-ink-2">{{ kyc.rejectionReason }}</span>
      </div>

      <!-- Only a submission awaiting review takes a decision. -->
      <div
        v-if="kyc.status !== 'pending'"
        class="bg-white border border-line rounded-card px-4 py-3 mt-4 text-sm text-ink-2"
      >
        <template v-if="kyc.status === 'verified'">
          Verified at Tier {{ kyc.tier }} on {{ fmt(kyc.verifiedAt) }}. Nothing to review.
        </template>
        <template v-else-if="kyc.status === 'rejected'">
          Rejected. A new submission will appear here for review.
        </template>
        <template v-else>Not submitted for review yet.</template>
      </div>

      <div v-else class="bg-white border border-line rounded-card p-4 mt-4">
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

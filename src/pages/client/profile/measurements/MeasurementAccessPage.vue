<script setup lang="ts">
// "Who can see my measurements" (FRONTEND_TODO F.1), `/client/profile/
// measurements/access`. Two lists from GET /me/measurements/access:
//
// - Tailors: whoever is sewing an active order. Read-only, because that
//   access ends on its own when the order completes or is cancelled.
// - Shops: partner shops the client linked with a one-time code. Each can be
//   disconnected (DELETE /me/measurement-grants/:grant).
//
// The list is re-read every time the page comes back into view, because a
// shop links outside the app (the client pastes the code there) and a
// deleted pinned profile ends its shop's connection server-side.
defineOptions({ name: 'MeasurementAccessPage' });
import { computed, onActivated, onMounted, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import ConnectShopSheet from '@/components/domain/ConnectShopSheet.vue';
import { RequestException } from '@/Exceptions/RequestException';
import {
  measurementsApi,
  type MeasurementAccess,
  type MeasurementPartner,
  type PartnerScope,
} from '@/services/api/measurements';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { demoMeasurementAccess, isDemoEmail } from '@/utils/demo-account';
import { formatTimeAgo } from '@/utils/format';
import { toastUserError } from '@/utils/user-error';

const auth = useAuthStore();
const ui = useUiStore();

const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

const access = ref<MeasurementAccess>({ holders: [], partners: [] });
const loading = ref(true);
const failed = ref(false);

async function load() {
  failed.value = false;
  try {
    access.value = isDemo.value ? demoMeasurementAccess() : await measurementsApi.access();
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);
onActivated(() => {
  if (!loading.value) void load();
});

const holders = computed(() => access.value.holders);
const partners = computed(() => access.value.partners);
const isEmpty = computed(() => !holders.value.length && !partners.value.length);

const SCOPE_LABEL: Record<PartnerScope, string> = {
  sizes: 'Sizes',
  measurements: 'Exact measurements',
};

// Lower-case the relative time so it reads inside a sentence ("Connected
// yesterday"), keeping month names capitalised ("Connected Nov 3").
function ago(iso: string): string {
  const text = formatTimeAgo(iso);
  return /^(Yesterday|just now)/i.test(text) ? text.toLowerCase() : text;
}

// ── Disconnect ──
const pending = ref<MeasurementPartner | null>(null);
const disconnecting = ref(false);
const showConfirm = computed({
  get: () => pending.value !== null,
  set: (open: boolean) => {
    if (!open) pending.value = null;
  },
});
const pendingName = computed(() => pending.value?.partnerName || 'this shop');

function dropRow(grantId: string) {
  access.value = {
    ...access.value,
    partners: access.value.partners.filter((p) => p.grantId !== grantId),
  };
}

async function disconnect() {
  const target = pending.value;
  if (!target || disconnecting.value) return;
  disconnecting.value = true;
  try {
    if (!isDemo.value) await measurementsApi.revokePartner(target.grantId);
    dropRow(target.grantId);
    ui.toast(`${target.partnerName || 'The shop'} can no longer see your measurements`, 'success');
  } catch (err) {
    const status = err instanceof RequestException ? err.statusCode : 0;
    if (status === 403 || status === 404) {
      // Not ours, or already gone: the row is stale either way.
      dropRow(target.grantId);
      void load();
    } else {
      toastUserError(ui, err, 'Could not disconnect the shop. Try again.');
    }
  } finally {
    disconnecting.value = false;
    pending.value = null;
  }
}

// ── Connect a shop ──
const showConnect = ref(false);
</script>

<template>
  <TopBar title="Who can see my measurements" back-fallback="/client/profile/measurements" />

  <section class="px-5 pt-3 pb-3 bg-white">
    <p class="text-sm text-cui-body leading-relaxed">
      Your measurements are private. Only a tailor sewing for you and the shops you connect can see
      them, and you can disconnect a shop at any time.
    </p>
  </section>

  <section v-if="loading" class="bg-white divide-y divide-cui-line">
    <div v-for="i in 2" :key="`sk-${i}`" class="px-5 py-4">
      <AppSkeleton w="w-1/3" h="h-4" />
      <AppSkeleton w="w-2/3" h="h-3" class="mt-2.5" />
    </div>
  </section>

  <div v-else-if="failed" class="text-center bg-white pb-6">
    <AppEmptyState
      icon="generic"
      title="Could not load this list"
      body="Check your connection and try again."
    />
    <button type="button" class="text-sm font-bold text-cui-accent -mt-6 py-2 px-4" @click="load">
      Try again
    </button>
  </div>

  <AppEmptyState
    v-else-if="isEmpty"
    icon="measure"
    title="Nobody can see your measurements"
    body="Connect a shop to have what you browse there sized for you."
  >
    <button class="text-sm font-bold text-cui-accent" @click="showConnect = true">
      Connect a shop →
    </button>
  </AppEmptyState>

  <template v-else>
    <!-- Shops -->
    <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">SHOPS</div>
    <section class="bg-white divide-y divide-cui-line">
      <p v-if="!partners.length" class="px-5 py-4 text-sm text-cui-mute">No shops connected yet.</p>
      <div v-for="p in partners" :key="p.grantId" class="px-5 py-4" data-testid="partner-row">
        <div class="flex items-start gap-3">
          <span
            class="w-10 h-10 rounded-[12px] bg-cui-accent/10 text-cui-accent grid place-items-center shrink-0"
          >
            <svg
              viewBox="0 0 24 24"
              class="w-5 h-5 fill-none stroke-current"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9l1.5-5h15L21 9" />
              <path d="M4 9v11h16V9" />
              <path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0" />
            </svg>
          </span>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate">
              {{ p.partnerName || 'A shop' }}
            </div>
            <div class="flex flex-wrap gap-1.5 mt-1.5">
              <span
                v-for="s in p.scopes"
                :key="s"
                :class="[
                  'text-[11px] font-semibold px-2 py-0.5 rounded-md',
                  s === 'measurements'
                    ? 'bg-cui-warn/10 text-cui-ink'
                    : 'bg-cui-accent/10 text-cui-accent-deep',
                ]"
              >
                {{ SCOPE_LABEL[s] ?? s }}
              </span>
            </div>
            <div class="text-xs text-cui-mute mt-1.5 leading-snug">
              <template v-if="p.since">Connected {{ ago(p.since) }} · </template>
              <template v-if="p.lastUsedAt">Last used {{ ago(p.lastUsedAt) }}</template>
              <template v-else>Not used yet</template>
            </div>
          </div>
          <button
            type="button"
            class="shrink-0 text-xs font-bold text-cui-err px-2.5 py-1.5 rounded-btn hover:bg-cui-err/5 transition-colors"
            @click="pending = p"
          >
            Disconnect
          </button>
        </div>
      </div>
    </section>

    <!-- Tailors -->
    <template v-if="holders.length">
      <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">TAILORS</div>
      <section class="bg-white divide-y divide-cui-line">
        <div v-for="h in holders" :key="h.orderId" class="px-5 py-4" data-testid="holder-row">
          <div class="text-sm font-bold text-cui-ink truncate">
            {{ h.tailorName || 'Your tailor' }}
          </div>
          <div v-if="h.orderTitle" class="text-xs text-cui-body mt-0.5 truncate">
            {{ h.orderTitle }}
          </div>
          <div class="text-xs text-cui-mute mt-1">Until this order is completed or cancelled</div>
        </div>
      </section>
    </template>

    <div class="px-5 py-5">
      <button
        type="button"
        class="w-full py-2.5 rounded-full border border-cui-accent text-cui-accent text-sm font-bold hover:bg-cui-accent/5 transition-colors"
        @click="showConnect = true"
      >
        Connect a shop
      </button>
    </div>
  </template>

  <ConnectShopSheet v-model="showConnect" @done="load" />

  <ConfirmSheet
    v-model="showConfirm"
    :title="`Disconnect ${pendingName}?`"
    body="It will stop seeing your sizes and measurements straight away. You can connect it again with a new code."
    confirm-label="Disconnect"
    variant="danger"
    :loading="disconnecting"
    @confirm="disconnect"
    @cancel="pending = null"
  />
</template>

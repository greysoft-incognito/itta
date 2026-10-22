<script setup lang="ts">
// Plans for the signed-in role. Everything (names, prices, features, commission,
// whether a plan can be bought) comes from the admin-managed plans API.
import { computed, ref } from 'vue';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useRequest } from '@/services/alova';
import { usePaystackCheckout } from '@/composables/usePaystackCheckout';
import {
  subscriptionsApi,
  type BillingCycle,
  type CommissionKind,
  type Plan,
  type PlanAudience,
  type Subscription,
} from '@/services/api/subscriptions';
import { formatNaira } from '@/utils/format';

const auth = useAuthStore();
const ui = useUiStore();
const { busy: starting, checkout } = usePaystackCheckout();

const audience = computed<PlanAudience>(() => {
  const role = auth.role;
  return role === 'tailor' || role === 'seller' ? role : 'client';
});
const audienceLabel = computed(() => `${audience.value}s`.toUpperCase());

const { data: plans, loading } = useRequest(() => subscriptionsApi.plans(), {
  immediate: true,
  initialData: [] as Plan[],
});
const { data: myPlan, send: reloadMyPlan } = useRequest(
  () => subscriptionsApi.myPlan(audience.value),
  { immediate: true },
);
const { data: subscriptions, send: reloadSubs } = useRequest(() => subscriptionsApi.mine(), {
  immediate: true,
  initialData: [] as Subscription[],
});

/** This role's plans, lowest tier first. */
const rolePlans = computed(() =>
  plans.value
    .filter((p) => p.audience === audience.value && p.status === 'active')
    .sort((a, b) => a.rank - b.rank),
);
const currentCode = computed(() => myPlan.value?.plan?.code ?? null);

const activeSub = computed<Subscription | null>(
  () =>
    subscriptions.value.find((s) => s.status === 'active' && s.plan?.audience === audience.value) ??
    null,
);

// Yearly billing is offered when any plan here sells yearly.
const cycle = ref<BillingCycle>('monthly');
const offersYearly = computed(() => rolePlans.value.some((p) => p.annualAmount != null));

function priceFor(plan: Plan): number | null {
  return cycle.value === 'yearly' ? plan.annualAmount : plan.amount;
}

/** Months saved by paying yearly, e.g. "save 2 months". */
function yearlySaving(plan: Plan): string | null {
  if (!plan.annualAmount || !plan.amount) return null;
  const months = Math.round(12 - plan.annualAmount / plan.amount);
  return months > 0 ? `save ${months} month${months === 1 ? '' : 's'}` : null;
}

/** The plan one tier below, for the "Everything in …" line. */
function lowerPlan(plan: Plan): Plan | null {
  const lower = rolePlans.value.filter((p) => p.rank < plan.rank);
  return lower.length ? lower[lower.length - 1]! : null;
}

const COMMISSION_LABEL: Record<CommissionKind, string> = {
  sew_job: 'sew jobs',
  marketplace: 'ready-to-wear sales',
  fabric: 'fabric sales',
  rental: 'rentals',
};

/** Commission lines a provider sees on each plan. */
function commissionLines(plan: Plan): string[] {
  if (audience.value === 'client' || !plan.commissionBps) return [];
  const kinds: CommissionKind[] =
    audience.value === 'tailor' ? ['sew_job'] : ['marketplace', 'fabric'];
  return kinds
    .filter((kind) => plan.commissionBps?.[kind] != null)
    .map(
      (kind) =>
        `${(plan.commissionBps![kind]! / 100).toFixed(0)}% commission on ${COMMISSION_LABEL[kind]}`,
    );
}

const { send: startSubscribe } = useRequest(
  (planId: string, billingCycle: BillingCycle) => subscriptionsApi.subscribe(planId, billingCycle),
  { immediate: false },
);
const { send: verify } = useRequest((reference: string) => subscriptionsApi.verify(reference), {
  immediate: false,
});

function subscribe(plan: Plan): void {
  const billingCycle = cycle.value;
  void checkout(
    async () => {
      const { accessCode, reference } = await startSubscribe(plan.id, billingCycle);

      return { accessCode, reference };
    },
    async (reference) => {
      const result = await verify(reference);
      if (result.active) {
        auth.setSubscriber(true);
        ui.toast(`${plan.name} is active`, 'success');
      } else {
        ui.toast('Payment is processing, your plan will activate shortly', 'info');
      }
      await Promise.all([reloadSubs(), reloadMyPlan()]);
    },
  );
}
</script>

<template>
  <HeroShell
    title="Plans"
    back-fallback="/settings"
    gradient="linear-gradient(160deg, #0D1B2A, #1B2D45)"
  >
    <div
      class="inline-flex items-center gap-1.5 bg-cui-accent/10 border border-cui-accent/30 px-2.5 py-1 rounded-md text-[10px] leading-4 font-medium tracking-wide text-cui-accent-deep mb-3"
    >
      FOR {{ audienceLabel }}
    </div>
    <h1 class="font-display text-4xl font-bold leading-tight">Plans</h1>
    <p class="text-sm text-white/70 mt-2 leading-relaxed">
      You're on <span class="font-bold text-white">{{ myPlan?.plan?.name ?? 'Free' }}</span
      >.
      <template v-if="activeSub?.currentPeriodEnd">
        Renews {{ new Date(activeSub.currentPeriodEnd).toLocaleDateString() }}.
      </template>
    </p>

    <!-- Billing cycle -->
    <div
      v-if="offersYearly"
      class="mt-5 inline-flex rounded-full bg-white/10 p-1 text-xs font-bold"
      role="tablist"
    >
      <button
        v-for="option in ['monthly', 'yearly'] as const"
        :key="option"
        type="button"
        role="tab"
        :aria-selected="cycle === option"
        :class="[
          'px-4 py-1.5 rounded-full transition-colors capitalize',
          cycle === option ? 'bg-white text-cui-ink' : 'text-white/70',
        ]"
        @click="cycle = option"
      >
        {{ option }}
      </button>
    </div>
  </HeroShell>

  <section v-if="loading && !rolePlans.length" class="px-5 py-8 text-sm text-cui-mute">
    Loading plans…
  </section>

  <section v-else class="px-5 py-5 grid gap-4">
    <article
      v-for="plan in rolePlans"
      :key="plan.id"
      :class="[
        'rounded-card border bg-white p-5',
        plan.code === currentCode
          ? 'border-cui-accent ring-2 ring-cui-accent/20'
          : 'border-cui-line',
      ]"
    >
      <header class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="font-display text-xl font-bold text-cui-ink">{{ plan.name }}</h2>
          <p v-if="plan.description" class="text-[12px] text-cui-body mt-0.5 leading-relaxed">
            {{ plan.description }}
          </p>
        </div>
        <span
          v-if="plan.code === currentCode"
          class="shrink-0 text-[10px] font-bold tracking-wider px-2 py-1 rounded-md bg-cui-accent/10 text-cui-accent-deep"
        >
          CURRENT
        </span>
      </header>

      <div class="mt-3 flex items-baseline gap-1.5 flex-wrap">
        <template v-if="plan.isDefault || plan.amount === 0">
          <span class="font-display text-3xl font-bold text-cui-ink">{{ formatNaira(0) }}</span>
          <span class="text-sm text-cui-mute">forever</span>
        </template>
        <template v-else-if="priceFor(plan) != null">
          <span class="font-display text-3xl font-bold text-cui-ink">
            {{ formatNaira(priceFor(plan)!) }}
          </span>
          <span class="text-sm text-cui-mute">/{{ cycle === 'yearly' ? 'year' : 'month' }}</span>
          <span
            v-if="cycle === 'yearly' && yearlySaving(plan)"
            class="text-[11px] font-bold text-cui-accent-deep"
          >
            {{ yearlySaving(plan) }}
          </span>
        </template>
        <span v-else class="text-sm text-cui-mute">Monthly billing only</span>
      </div>

      <ul class="mt-4 grid gap-2">
        <li
          v-for="line in commissionLines(plan)"
          :key="line"
          class="flex gap-2 text-sm font-bold text-cui-ink"
        >
          <span class="text-cui-accent">%</span>
          {{ line }}
        </li>
        <li v-if="lowerPlan(plan)" class="flex gap-2 text-sm text-cui-body">
          <span class="text-cui-accent">✓</span>
          Everything in {{ lowerPlan(plan)!.name }}
        </li>
        <li
          v-for="feature in plan.features"
          :key="feature.id"
          :class="[
            'flex gap-2 text-sm',
            feature.included ? 'text-cui-body' : 'text-cui-mute line-through',
          ]"
        >
          <span :class="feature.included ? 'text-cui-accent' : 'text-cui-mute'">
            {{ feature.included ? '✓' : '✗' }}
          </span>
          {{ feature.label }}
        </li>
      </ul>

      <div v-if="!plan.isDefault && plan.code !== currentCode" class="mt-5">
        <AppButton
          v-if="plan.billingEnabled && priceFor(plan) != null"
          variant="gold"
          :disabled="starting"
          @click="subscribe(plan)"
        >
          {{ starting ? 'Opening checkout…' : `Get ${plan.name}` }}
        </AppButton>
        <p
          v-else-if="!plan.billingEnabled"
          class="text-[12px] text-cui-body leading-relaxed bg-cui-panel rounded-btn px-3 py-2.5"
        >
          Free during launch. The Itta team activates {{ plan.name }} for {{ audience }}s, no
          payment needed.
        </p>
      </div>
    </article>

    <p class="text-[11px] text-cui-mute text-center leading-relaxed">
      Secure payment via Paystack. Cancel anytime; your plan runs to the end of the period.
    </p>
  </section>
</template>

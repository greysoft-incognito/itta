<script setup lang="ts">
import { computed } from 'vue';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppButton from '@/components/ui/AppButton.vue';
import Icon from '@/components/icons/Icon.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useRequest } from '@/services/alova';
import { usePaystackCheckout } from '@/composables/usePaystackCheckout';
import { subscriptionsApi, type Plan, type Subscription } from '@/services/api/subscriptions';
import { formatNaira } from '@/utils/format';

const auth = useAuthStore();
const ui = useUiStore();
const { busy: starting, checkout } = usePaystackCheckout();

const isTailor = computed(() => auth.role === 'tailor');
const audience = computed(() => (isTailor.value ? 'Tailors' : 'Clients'));

// Live plans + the caller's subscriptions.
const { data: plans, loading } = useRequest(() => subscriptionsApi.plans(), {
  immediate: true,
  initialData: [] as Plan[],
});
const { data: subscriptions, send: reloadSubs } = useRequest(() => subscriptionsApi.mine(), {
  immediate: true,
  initialData: [] as Subscription[],
});

// The plan that applies to this user's role.
const plan = computed<Plan | null>(
  () => plans.value.find((p) => p.audience === auth.role && p.status === 'active') ?? null,
);

const activeSub = computed<Subscription | null>(
  () =>
    subscriptions.value.find((s) => s.status === 'active' && s.plan?.audience === auth.role) ??
    null,
);

const planName = computed(() => plan.value?.name ?? (isTailor.value ? 'Itta Pro' : 'Itta Plus'));
const monthlyPrice = computed(() => plan.value?.amount ?? (isTailor.value ? 4500 : 2500));
const features = computed(() => (plan.value?.features ?? []).filter((f) => f.included));

// Subscribe via the shared Paystack Inline checkout (popup, no redirect). The
// transaction is initialised server-side; the popup just renders it.
const { send: startSubscribe } = useRequest(
  (planId: string) => subscriptionsApi.subscribe(planId),
  { immediate: false },
);
const { send: verify } = useRequest((reference: string) => subscriptionsApi.verify(reference), {
  immediate: false,
});

function subscribe(): void {
  if (!plan.value) {
    return;
  }
  const planId = plan.value.id;
  void checkout(
    async () => {
      const { accessCode, reference } = await startSubscribe(planId);

      return { accessCode, reference };
    },
    async (reference) => {
      const result = await verify(reference);
      if (result.active) {
        auth.setSubscriber(true);
        ui.toast('Subscription active', 'success');
      } else {
        ui.toast('Payment is processing — your subscription will activate shortly', 'info');
      }
      await reloadSubs();
    },
  );
}
</script>

<template>
  <HeroShell
    :title="planName"
    back-fallback="/settings"
    gradient="linear-gradient(160deg, #0D1B2A, #1B2D45)"
  >
    <div
      class="inline-flex items-center gap-1.5 bg-cui-accent/10 border border-cui-accent/30 px-2.5 py-1 rounded-md text-[10px] leading-4 font-medium tracking-wide text-cui-accent-deep mb-3"
    >
      <Icon name="bolt" :size="11" class="inline-block align-text-bottom" />
      FOR {{ audience.toUpperCase() }}
    </div>
    <h1 class="font-display text-4xl font-bold leading-tight">{{ planName }}</h1>
    <p class="text-sm text-white/70 mt-2 leading-relaxed">
      Unlock
      {{
        isTailor
          ? 'more visibility and the tools to manage scale'
          : 'premium designs and a smoother experience'
      }}.
    </p>
    <div class="mt-5 flex items-baseline gap-1.5">
      <span class="font-display text-4xl font-bold text-cui-accent">{{
        formatNaira(monthlyPrice)
      }}</span>
      <span class="text-sm text-white/60">/{{ plan?.interval ?? 'month' }}</span>
    </div>
    <div
      v-if="activeSub"
      class="mt-3 inline-flex items-center gap-1.5 bg-green-500/15 border border-green-400/30 px-2.5 py-1 rounded-md text-[11px] font-bold text-green-300"
    >
      ✓ Active{{
        activeSub.currentPeriodEnd
          ? ` · renews ${new Date(activeSub.currentPeriodEnd).toLocaleDateString()}`
          : ''
      }}
    </div>
  </HeroShell>

  <!-- Features, edge-to-edge list, hairline separators. -->
  <section v-if="loading && !plan" class="px-5 py-8 text-sm text-cui-mute">Loading plan…</section>
  <section v-else class="bg-white border-y border-cui-line mt-4">
    <article
      v-for="(f, i) in features"
      :key="f.id"
      :class="['px-5 py-4 flex gap-3', i > 0 && 'border-t border-cui-line']"
    >
      <span class="text-xl flex-shrink-0 text-cui-accent">✦</span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-cui-ink">{{ f.label }}</div>
        <p v-if="f.description" class="text-[12px] text-cui-body leading-relaxed mt-0.5">
          {{ f.description }}
        </p>
      </div>
    </article>
  </section>

  <!-- CTA -->
  <section class="px-5 pb-8 grid gap-2.5 bg-white">
    <AppButton v-if="activeSub" variant="gold" disabled> You're subscribed </AppButton>
    <AppButton v-else variant="gold" :disabled="starting || !plan" @click="subscribe">
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-current fill-none"
        stroke-width="2.5"
        stroke-linecap="round"
      >
        <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
      </svg>
      {{
        starting
          ? 'Redirecting…'
          : `Subscribe · ${formatNaira(monthlyPrice)}/${plan?.interval ?? 'month'}`
      }}
    </AppButton>
    <p class="text-[11px] text-cui-mute text-center leading-relaxed">
      Secure payment via Paystack. {{ formatNaira(monthlyPrice) }} billed each
      {{ plan?.interval ?? 'month' }}; cancel anytime.
    </p>
  </section>
</template>

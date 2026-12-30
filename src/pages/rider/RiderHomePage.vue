<script setup lang="ts">
// Rider home: duty toggle + the offers queue.
//
// Going online is the single most important control in the app — offers only
// reach riders who are on duty — so it sits at the top and states plainly
// what it changes.
//
// Backend is NOT LANDED (§8.z). Every read degrades via `isServerGap` into a
// "delivery isn't live yet" panel rather than an error, and the empty state
// distinguishes three genuinely different situations: you're off duty, there
// are no runs right now, or the feature isn't switched on yet.
defineOptions({ name: 'RiderHomePage' });
import { computed, onActivated, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppToggle from '@/components/ui/AppToggle.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import RiderRunCard from '@/components/rider/RiderRunCard.vue';
import { ridersApi } from '@/services/api/riders';
import { riderRunApi } from '@/services/api/shipments';
import { useUiStore } from '@/stores/ui';
import { useAuthStore } from '@/stores/auth';
import { isServerGap, toastUserError } from '@/utils/user-error';
import { useLiveRefresh } from '@/composables/useLiveRefresh';
import type { Rider, Shipment } from '@/types/domain';

const ui = useUiStore();
const auth = useAuthStore();
const router = useRouter();

const rider = ref<Rider | null>(null);
const offers = ref<Shipment[]>([]);
const activeRun = ref<Shipment | null>(null);
const loading = ref(true);
/** The endpoints don't exist yet; show the not-live panel, never an error. */
const backendMissing = ref(false);
const togglingDuty = ref(false);
const acceptingId = ref<string | null>(null);

const online = computed(() => rider.value?.online ?? false);

async function load(): Promise<void> {
  try {
    const [me, active] = await Promise.all([ridersApi.me(), riderRunApi.active()]);
    rider.value = me;
    activeRun.value = active;
    backendMissing.value = false;
    // Only pull offers when they can actually act on one.
    offers.value = me.online && !active ? (await riderRunApi.offers({ perPage: 20 })).data : [];
  } catch (err) {
    if (isServerGap(err)) {
      backendMissing.value = true;
      return;
    }
    // A real failure on a screen the rider opened deliberately — say so.
    toastUserError(ui, err, "Couldn't load your runs.", 'rider:home');
  } finally {
    loading.value = false;
  }
}

void load();
onActivated(() => void load());
// Offers are time-sensitive: another rider can take one at any moment.
useLiveRefresh(() => load().catch(() => {}), {
  intervalMs: 20_000,
  pollWhen: () => online.value && !activeRun.value && !backendMissing.value,
});

async function toggleDuty(next: boolean): Promise<void> {
  if (togglingDuty.value || !rider.value) return;
  togglingDuty.value = true;
  const previous = rider.value.online;
  rider.value = { ...rider.value, online: next }; // optimistic
  try {
    rider.value = await ridersApi.setOnline(next);
    ui.toast(next ? "You're on duty" : "You're off duty", next ? 'success' : 'info');
    await load();
  } catch (err) {
    if (rider.value) rider.value = { ...rider.value, online: previous }; // roll back
    toastUserError(ui, err, "Couldn't change your duty status.", 'rider:duty');
  } finally {
    togglingDuty.value = false;
  }
}

async function accept(run: Shipment): Promise<void> {
  if (acceptingId.value) return;
  acceptingId.value = run.id;
  try {
    await riderRunApi.accept(run.id);
    ui.toast('Run accepted', 'success');
    await router.push('/rider/run');
  } catch (err) {
    // 409 = another rider won the race. That's a real business message, so
    // the standard passes it through; refresh so the list stops lying.
    toastUserError(
      ui,
      err,
      'Could not accept that run. The list has been refreshed.',
      'rider:accept',
    );
    await load();
  } finally {
    acceptingId.value = null;
  }
}

const firstName = computed(() => (auth.user?.name ?? 'there').split(' ')[0]);

usePageRefresh(load);
</script>

<template>
  <header class="px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-3 bg-white">
    <h1 class="font-display text-2xl text-cui-ink leading-tight">Hi {{ firstName }}</h1>
    <p class="text-xs text-cui-mute mt-0.5">
      {{ online ? 'On duty — runs will come to you' : "Off duty — you won't get offers" }}
    </p>
  </header>

  <!-- Duty toggle -->
  <section class="px-5 pb-4 bg-white">
    <div
      :class="[
        'flex items-center gap-3 rounded-card border px-4 py-3.5 transition-colors',
        online ? 'border-cui-ok/30 bg-cui-ok/5' : 'border-cui-line bg-cui-panel',
      ]"
    >
      <span
        :class="[
          'w-2.5 h-2.5 rounded-full shrink-0',
          online ? 'bg-cui-ok animate-pulse-dot' : 'bg-cui-mute',
        ]"
      />
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-cui-ink">{{ online ? 'On duty' : 'Off duty' }}</div>
        <div class="text-xs text-cui-body mt-0.5">
          {{
            online ? 'You can be offered runs in your area.' : 'Go on duty to start receiving runs.'
          }}
        </div>
      </div>
      <AppToggle
        :model-value="online"
        :disabled="togglingDuty || backendMissing"
        @update:model-value="toggleDuty"
      />
    </div>
  </section>

  <!-- Delivery isn't switched on yet: graceful, not an error. -->
  <AppEmptyState
    v-if="backendMissing"
    icon="orders"
    title="Deliveries aren't live yet"
    body="The rider network is being switched on. Your account is ready — you'll start seeing runs here as soon as it goes live."
  />

  <template v-else>
    <!-- One run at a time: if they hold one, that's the only thing that matters. -->
    <section v-if="activeRun" class="px-5 py-4">
      <div class="text-[11px] font-bold tracking-[0.14em] text-cui-mute mb-2">YOUR ACTIVE RUN</div>
      <RiderRunCard :run="activeRun" @open="router.push('/rider/run')" />
    </section>

    <template v-else>
      <section v-if="loading" class="px-5 py-4 grid gap-3">
        <AppSkeleton v-for="i in 3" :key="`sk-${i}`" class="h-28 rounded-card" />
      </section>

      <AppEmptyState
        v-else-if="!online"
        icon="orders"
        title="You're off duty"
        body="Flip the switch above to start receiving delivery runs near you."
      />

      <AppEmptyState
        v-else-if="!offers.length"
        icon="orders"
        title="No runs right now"
        body="You're on duty and first in line. We'll show runs here the moment one comes up nearby."
      />

      <section v-else class="px-5 py-4 grid gap-3">
        <div class="text-[11px] font-bold tracking-[0.14em] text-cui-mute">
          {{ offers.length }} RUN{{ offers.length === 1 ? '' : 'S' }} AVAILABLE
        </div>
        <RiderRunCard
          v-for="run in offers"
          :key="run.id"
          :run="run"
          show-accept
          :accepting="acceptingId === run.id"
          @accept="accept(run)"
        />
      </section>
    </template>
  </template>
</template>

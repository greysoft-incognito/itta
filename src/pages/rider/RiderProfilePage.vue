<script setup lang="ts">
// Rider profile: who they are, how they're doing, and the way out.
// Deliberately thin — a rider account is provisioned by ops, so there's
// nothing here to edit; this is identity, standing, and sign-out.
defineOptions({ name: 'RiderProfilePage' });
import { computed, onActivated, ref } from 'vue';
import { RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { ridersApi } from '@/services/api/riders';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';
import type { Rider, RiderVehicle } from '@/types/domain';

const auth = useAuthStore();
const ui = useUiStore();

const rider = ref<Rider | null>(null);
const loading = ref(true);
const backendMissing = ref(false);

async function load(): Promise<void> {
  try {
    rider.value = await ridersApi.me();
    backendMissing.value = false;
  } catch (err) {
    if (isServerGap(err)) {
      backendMissing.value = true;
      return;
    }
    toastUserError(ui, err, "Couldn't load your profile.", 'rider:profile');
  } finally {
    loading.value = false;
  }
}
void load();
onActivated(() => void load());

const VEHICLE_LABEL: Record<RiderVehicle, string> = {
  bike: 'Motorbike',
  car: 'Car',
  van: 'Van',
  foot: 'On foot',
};

const name = computed(() => rider.value?.name ?? auth.user?.name ?? 'Rider');
</script>

<template>
  <TopBar title="Profile" back-fallback="/rider" />

  <section class="px-5 py-5 bg-white border-b border-cui-line flex items-center gap-3.5">
    <AppAvatar :name="name" :src="auth.user?.avatarUrl" size="lg" shape="circle" />
    <div class="min-w-0">
      <div class="text-base font-bold text-cui-ink truncate">{{ name }}</div>
      <div class="text-xs text-cui-mute mt-0.5">
        <template v-if="rider">
          {{ VEHICLE_LABEL[rider.vehicle] }}
          <span v-if="rider.plateNumber">· {{ rider.plateNumber }}</span>
          <span v-if="rider.city">· {{ rider.city }}</span>
        </template>
        <template v-else>Itta rider</template>
      </div>
    </div>
  </section>

  <section v-if="loading" class="px-5 py-4">
    <AppSkeleton class="h-20 rounded-card" />
  </section>

  <!-- Standing. Not gamified: a rider's rating affects their work, so it's
       stated plainly rather than dressed up. -->
  <section v-else-if="rider" class="px-5 py-4 grid grid-cols-3 gap-2.5">
    <div class="bg-white border border-cui-line rounded-card px-3 py-3">
      <div class="text-[11px] text-cui-mute font-bold tracking-wide">RATING</div>
      <div class="text-sm font-bold text-cui-ink mt-0.5 tabular-nums">
        {{ rider.rating ? rider.rating.toFixed(1) : '—' }}
      </div>
    </div>
    <div class="bg-white border border-cui-line rounded-card px-3 py-3">
      <div class="text-[11px] text-cui-mute font-bold tracking-wide">COMPLETED</div>
      <div class="text-sm font-bold text-cui-ink mt-0.5 tabular-nums">
        {{ rider.completedRuns }}
      </div>
    </div>
    <div class="bg-white border border-cui-line rounded-card px-3 py-3">
      <div class="text-[11px] text-cui-mute font-bold tracking-wide">FAILED</div>
      <div class="text-sm font-bold text-cui-ink mt-0.5 tabular-nums">
        {{ rider.failedRuns }}
      </div>
    </div>
  </section>

  <section v-else-if="backendMissing" class="px-5 py-4">
    <div
      class="px-3.5 py-3 rounded-card bg-cui-panel border border-cui-line text-xs text-cui-body leading-relaxed"
    >
      Your run stats will appear here once the rider network is live.
    </div>
  </section>

  <section class="px-5 py-4 grid gap-2">
    <RouterLink
      to="/settings/support"
      class="flex items-center justify-between bg-white border border-cui-line rounded-card px-4 py-3.5"
    >
      <span class="text-sm font-bold text-cui-ink">Get help</span>
      <span class="text-cui-mute">›</span>
    </RouterLink>
    <RouterLink
      to="/logout"
      class="flex items-center justify-between bg-white border border-cui-line rounded-card px-4 py-3.5"
    >
      <span class="text-sm font-bold text-cui-err">Sign out</span>
      <span class="text-cui-mute">›</span>
    </RouterLink>
  </section>
</template>

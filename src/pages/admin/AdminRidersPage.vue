<script setup lang="ts">
// Rider roster + provisioning (§8.z).
//
// Riders never self-register — same policy as curators — so this page is the
// ONLY way a rider account comes into existence. Suspending is preferred to
// deleting: a rider's run history is evidence attached to real deliveries.
import { computed, ref } from 'vue';
import { ridersApi, type CreateRiderInput } from '@/services/api/riders';
import { useUiStore } from '@/stores/ui';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import { isServerGap, toastUserError } from '@/utils/user-error';
import type { Rider, RiderVehicle } from '@/types/domain';

const ui = useUiStore();

const riders = ref<Rider[]>([]);
const loading = ref(true);
const backendMissing = ref(false);
const busyId = ref<string | null>(null);
const creating = ref(false);
const showForm = ref(false);

const blank = (): CreateRiderInput => ({
  name: '',
  email: '',
  phone: '',
  city: '',
  vehicle: 'bike',
});
const form = ref<CreateRiderInput>(blank());

const VEHICLES: { value: RiderVehicle; label: string }[] = [
  { value: 'bike', label: 'Motorbike' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' },
  { value: 'foot', label: 'On foot' },
];

async function load(): Promise<void> {
  loading.value = true;
  try {
    riders.value = (await ridersApi.list({ perPage: 100 })).data;
    backendMissing.value = false;
  } catch (err) {
    if (isServerGap(err)) {
      backendMissing.value = true;
      return;
    }
    toastUserError(ui, err, "Couldn't load the rider roster.", 'admin:riders');
  } finally {
    loading.value = false;
  }
}
void load();

const canCreate = computed(
  () =>
    form.value.name.trim().length > 1 &&
    /.+@.+\..+/.test(form.value.email) &&
    form.value.phone.trim().length >= 7 &&
    form.value.city.trim().length > 1,
);

async function create(): Promise<void> {
  if (!canCreate.value || creating.value) return;
  creating.value = true;
  try {
    await ridersApi.create({
      ...form.value,
      name: form.value.name.trim(),
      email: form.value.email.trim(),
      phone: form.value.phone.trim(),
      city: form.value.city.trim(),
    });
    ui.toast('Rider account created', 'success');
    form.value = blank();
    showForm.value = false;
    await load();
  } catch (err) {
    toastUserError(ui, err, "Couldn't create that rider.", 'admin:rider-create');
  } finally {
    creating.value = false;
  }
}

const pendingSuspend = ref<Rider | null>(null);

function confirmSuspend(): void {
  const r = pendingSuspend.value;
  pendingSuspend.value = null;
  if (r) void setActive(r, false);
}

async function setActive(r: Rider, active: boolean): Promise<void> {
  if (busyId.value) return;
  busyId.value = r.id;
  try {
    await ridersApi.setActive(r.id, active);
    ui.toast(active ? 'Rider restored' : 'Rider suspended', active ? 'success' : 'info');
    await load();
  } catch (err) {
    toastUserError(ui, err, "Couldn't change that rider's status.", 'admin:rider-active');
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <section class="px-8 py-6">
    <div class="flex items-start justify-between mb-4">
      <div>
        <h1 class="font-display text-2xl font-bold text-navy-1 mb-1">Riders</h1>
        <p class="text-sm text-ink-3">
          Rider accounts are provisioned here — there is no self-signup.
        </p>
      </div>
      <button
        v-if="!backendMissing"
        type="button"
        class="px-3.5 py-1.5 rounded-full text-sm font-bold bg-navy-1 text-white"
        @click="showForm = !showForm"
      >
        {{ showForm ? 'Close' : 'Add rider' }}
      </button>
    </div>

    <div
      v-if="backendMissing"
      class="bg-white border border-line rounded-card px-5 py-6 text-sm text-ink-2"
    >
      <div class="font-bold text-navy-1 mb-1">Deliveries aren't live yet</div>
      The rider endpoints (§8.z) haven't shipped, so there's no roster to manage.
    </div>

    <template v-else>
      <!-- Provisioning form -->
      <div v-if="showForm" class="bg-white border border-line rounded-card p-5 mb-6 grid gap-3">
        <div class="grid grid-cols-2 gap-3">
          <label class="text-sm">
            <span class="block text-xs font-bold text-ink-2 mb-1">Full name</span>
            <input
              v-model="form.name"
              class="w-full border border-line rounded-btn px-3 py-2"
              placeholder="Musa Ibrahim"
            />
          </label>
          <label class="text-sm">
            <span class="block text-xs font-bold text-ink-2 mb-1">Email</span>
            <input
              v-model="form.email"
              type="email"
              class="w-full border border-line rounded-btn px-3 py-2"
              placeholder="rider@itta.ng"
            />
          </label>
          <label class="text-sm">
            <span class="block text-xs font-bold text-ink-2 mb-1">Phone</span>
            <input
              v-model="form.phone"
              class="w-full border border-line rounded-btn px-3 py-2"
              placeholder="080…"
            />
          </label>
          <label class="text-sm">
            <span class="block text-xs font-bold text-ink-2 mb-1">City</span>
            <input
              v-model="form.city"
              class="w-full border border-line rounded-btn px-3 py-2"
              placeholder="Kaduna"
            />
          </label>
          <label class="text-sm">
            <span class="block text-xs font-bold text-ink-2 mb-1">Vehicle</span>
            <select v-model="form.vehicle" class="w-full border border-line rounded-btn px-3 py-2">
              <option v-for="v in VEHICLES" :key="v.value" :value="v.value">{{ v.label }}</option>
            </select>
          </label>
          <label class="text-sm">
            <span class="block text-xs font-bold text-ink-2 mb-1">Plate (optional)</span>
            <input
              v-model="form.plateNumber"
              class="w-full border border-line rounded-btn px-3 py-2"
              placeholder="KAD-123-XY"
            />
          </label>
        </div>
        <div>
          <button
            type="button"
            class="px-4 py-2 rounded-full text-sm font-bold bg-navy-1 text-white disabled:opacity-50"
            :disabled="!canCreate || creating"
            @click="create"
          >
            {{ creating ? 'Creating…' : 'Create rider account' }}
          </button>
        </div>
      </div>

      <p v-if="loading" class="text-sm text-ink-3">Loading…</p>
      <p v-else-if="!riders.length" class="text-sm text-ink-3">
        No riders yet. Add one to start dispatching.
      </p>

      <div v-else class="bg-white border border-line rounded-card overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">Rider</th>
              <th class="text-left px-4 py-2.5">City</th>
              <th class="text-left px-4 py-2.5">Vehicle</th>
              <th class="text-left px-4 py-2.5">Duty</th>
              <th class="text-left px-4 py-2.5">Runs</th>
              <th class="text-left px-4 py-2.5">Rating</th>
              <th class="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr
              v-for="r in riders"
              :key="r.id"
              class="hover:bg-warm/40 cursor-pointer"
              @click="$router.push(`/admin/riders/${r.id}`)"
            >
              <td class="px-4 py-2.5">
                <div class="font-bold text-navy-1">{{ r.name }}</div>
                <div class="text-xs text-ink-3">{{ r.activeShipmentId ? 'On a run' : 'Free' }}</div>
              </td>
              <td class="px-4 py-2.5">{{ r.city }}</td>
              <td class="px-4 py-2.5">
                {{ VEHICLES.find((v) => v.value === r.vehicle)?.label ?? r.vehicle }}
                <span v-if="r.plateNumber" class="text-ink-3">· {{ r.plateNumber }}</span>
              </td>
              <td class="px-4 py-2.5">
                <span
                  :class="[
                    'text-[11px] font-bold px-2 py-1 rounded-btn',
                    r.online ? 'text-cui-ok bg-cui-ok/10' : 'text-ink-3 bg-warm',
                  ]"
                >
                  {{ r.online ? 'On duty' : 'Off duty' }}
                </span>
              </td>
              <td class="px-4 py-2.5 tabular-nums">
                {{ r.completedRuns }}
                <span v-if="r.failedRuns" class="text-cui-err">/ {{ r.failedRuns }} failed</span>
              </td>
              <td class="px-4 py-2.5 tabular-nums">
                {{ r.rating ? r.rating.toFixed(1) : '—' }}
              </td>
              <td class="px-4 py-2.5 text-right" @click.stop>
                <!-- Suspend, never delete: run history is evidence on real
                     deliveries and disputes. -->
                <button
                  type="button"
                  class="text-xs font-bold text-cui-err"
                  :disabled="busyId === r.id"
                  @click="pendingSuspend = r"
                >
                  Suspend
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>

  <ConfirmSheet
    :model-value="pendingSuspend !== null"
    title="Suspend this rider?"
    :body="`${pendingSuspend?.name ?? 'They'} stops receiving run offers immediately. Their run history is kept — suspending is not deleting.`"
    confirm-label="Suspend"
    variant="danger"
    @update:model-value="pendingSuspend = null"
    @confirm="confirmSuspend"
    @cancel="pendingSuspend = null"
  />
</template>

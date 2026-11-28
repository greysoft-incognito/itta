<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import MeasurementProfileCard from '@/components/domain/MeasurementProfileCard.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import ConnectShopSheet from '@/components/domain/ConnectShopSheet.vue';
import { useUiStore } from '@/stores/ui';
import { useMeasurementsStore } from '@/stores/measurements';
import { toastUserError } from '@/utils/user-error';

const router = useRouter();
const store = useMeasurementsStore();
const ui = useUiStore();

const showCreate = ref(false);
// Connect a shop sheet (FRONTEND_TODO F.1).
const showConnect = ref(false);
const newName = ref('Current');
const newUnit = ref<'cm' | 'in'>('cm');
const creating = ref(false);

// ── Per-profile quick actions (kebab on each card) ─────────────────────
// The actions sheet closes before rename/delete sub-sheets open, so each
// sub-flow pins its own target id instead of reading `actionsFor`.
const actionsFor = ref<string | null>(null);
const actionsProfile = computed(() => (actionsFor.value ? store.byId(actionsFor.value) : null));
const renameTarget = ref<string | null>(null);
const showRename = ref(false);
const renameValue = ref('');
const renaming = ref(false);
const deleteTarget = ref<string | null>(null);
const showDeleteConfirm = ref(false);
const deleting = ref(false);

function openActions(id: string) {
  actionsFor.value = id;
}
function startRename() {
  if (!actionsProfile.value) return;
  renameTarget.value = actionsProfile.value.id;
  renameValue.value = actionsProfile.value.label;
  actionsFor.value = null;
  showRename.value = true;
}
async function submitRename() {
  const id = renameTarget.value;
  if (!id || renaming.value || !renameValue.value.trim()) return;
  renaming.value = true;
  try {
    await store.rename(id, renameValue.value.trim());
    ui.toast('Profile renamed', 'success');
    showRename.value = false;
  } catch (err) {
    toastUserError(ui, err, 'Could not rename the profile.');
  } finally {
    renaming.value = false;
  }
}
async function actionSetDefault() {
  if (!actionsFor.value) return;
  const id = actionsFor.value;
  actionsFor.value = null;
  await store.setDefault(id);
  ui.toast('Default profile updated', 'success');
}
function startDelete() {
  if (!actionsProfile.value) return;
  deleteTarget.value = actionsProfile.value.id;
  actionsFor.value = null;
  showDeleteConfirm.value = true;
}
async function confirmDelete() {
  const id = deleteTarget.value;
  if (!id || deleting.value) return;
  deleting.value = true;
  try {
    await store.remove(id);
    ui.toast('Profile deleted', 'success');
    showDeleteConfirm.value = false;
  } catch (err) {
    toastUserError(ui, err, 'Could not delete the profile.');
  } finally {
    deleting.value = false;
  }
}

onMounted(() => {
  void store.load();
});

function openProfile(id: string) {
  void router.push(`/client/profile/measurements/${id}`);
}

async function setAsDefault(id: string) {
  await store.setDefault(id);
}

async function createProfile() {
  if (creating.value) return;
  creating.value = true;
  try {
    const p = await store.create(newName.value, newUnit.value);
    showCreate.value = false;
    newName.value = 'Current';
    newUnit.value = 'cm';
    await router.push(`/client/profile/measurements/${p.id}`);
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <TopBar title="Measurement profiles" back-fallback="/client/profile" />

  <section class="px-5 pt-3 pb-2 bg-white">
    <p class="text-sm text-cui-body leading-relaxed">
      Save more than one profile, for example one for everyday wear and another for formal /
      shapewear fittings. Your default profile is auto-attached to every sew request.
    </p>
  </section>

  <section v-if="store.loading && !store.profiles.length" class="bg-white divide-y divide-cui-line">
    <div v-for="i in 2" :key="`sk-${i}`" class="px-5 py-4">
      <AppSkeleton w="w-1/3" h="h-4" />
      <AppSkeleton w="w-full" h="h-1" class="mt-3" />
      <AppSkeleton w="w-1/2" h="h-3" class="mt-2.5" />
    </div>
  </section>

  <AppEmptyState
    v-else-if="!store.profiles.length"
    icon="measure"
    title="No measurement profiles yet"
    body="Save your body once, we attach it to every sew request you send."
  >
    <button class="text-sm font-bold text-cui-accent" @click="showCreate = true">
      Create your first profile →
    </button>
  </AppEmptyState>

  <!-- `divide-y` puts the hairline BETWEEN profiles only, the last row
       ends clean: no trailing divider, no bottom padding (the wrapper
       fits its contents; the sticky action bar below carries its own
       surface). -->
  <section v-else class="bg-white divide-y divide-cui-line">
    <MeasurementProfileCard
      v-for="p in store.profiles"
      :key="p.id"
      :profile="p"
      @open="openProfile"
      @make-default="setAsDefault"
      @actions="openActions"
    />
  </section>

  <!-- Sharing with partner shops (FRONTEND_TODO F.1). "Connect a shop" needs
       a profile to share, so both rows sit with the profile list. -->
  <template v-if="store.profiles.length">
    <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">SHARING</div>
    <section class="bg-white divide-y divide-cui-line">
      <button
        type="button"
        class="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-cui-panel transition-colors"
        @click="showConnect = true"
      >
        <span
          class="w-9 h-9 rounded-full bg-cui-accent/10 text-cui-accent grid place-items-center shrink-0"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M10 13a5 5 0 007.07 0l3-3a5 5 0 00-7.07-7.07l-1.5 1.5" />
            <path d="M14 11a5 5 0 00-7.07 0l-3 3a5 5 0 007.07 7.07l1.5-1.5" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Connect a shop</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            Share your sizes so what you browse there is sized for you.
          </span>
        </span>
        <span class="text-lg text-cui-mute">›</span>
      </button>
      <RouterLink
        to="/client/profile/measurements/access"
        class="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-cui-panel transition-colors"
      >
        <span
          class="w-9 h-9 rounded-full bg-cui-accent/10 text-cui-accent grid place-items-center shrink-0"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Who can see my measurements</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            Tailors on your orders and the shops you connected.
          </span>
        </span>
        <span class="text-lg text-cui-mute">›</span>
      </RouterLink>
    </section>
  </template>

  <ConnectShopSheet
    v-model="showConnect"
    @done="router.push('/client/profile/measurements/access')"
  />

  <!-- Clearance so the fixed bar never covers the last profile row. -->
  <div v-if="!(store.loading && !store.profiles.length)" class="h-24" />

  <!-- Primary add action, pinned to the viewport bottom (replaces the
       old + icon in the top bar). Filled accent, same treatment as the
       cart's checkout button. `:inline="false"` teleports it to <body>
       so position:fixed can't be broken by a transformed ancestor
       (route-transition wrappers), the bar must NEVER scroll. -->
  <BottomActionBar v-if="!(store.loading && !store.profiles.length)" :inline="false">
    <button
      type="button"
      class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-cui-accent text-white text-sm font-bold transition-colors hover:bg-cui-accent-deep"
      @click="showCreate = true"
    >
      Add new measurement
    </button>
  </BottomActionBar>

  <!-- Per-profile quick actions -->
  <AppBottomSheet
    :model-value="actionsFor != null"
    :title="actionsProfile?.label ?? 'Profile'"
    sub="Quick actions"
    @update:model-value="(v: boolean) => !v && (actionsFor = null)"
  >
    <div class="grid gap-2 pb-2">
      <button
        type="button"
        class="flex items-center gap-3 px-4 py-3.5 rounded-btn bg-cui-panel hover:bg-cui-line/60 transition-colors text-left"
        @click="startRename"
      >
        <span
          class="w-9 h-9 rounded-full bg-cui-accent/10 text-cui-accent grid place-items-center shrink-0"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Rename</span>
          <span class="block text-xs text-cui-mute mt-0.5"
            >Change how this profile is labelled.</span
          >
        </span>
      </button>

      <button
        v-if="actionsProfile && !actionsProfile.isDefault"
        type="button"
        class="flex items-center gap-3 px-4 py-3.5 rounded-btn bg-cui-panel hover:bg-cui-line/60 transition-colors text-left"
        @click="actionSetDefault"
      >
        <span
          class="w-9 h-9 rounded-full bg-cui-accent/10 text-cui-accent grid place-items-center shrink-0"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polygon
              points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
            />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Set as default</span>
          <span class="block text-xs text-cui-mute mt-0.5"
            >Auto-attach this profile to sew requests.</span
          >
        </span>
      </button>

      <button
        type="button"
        class="flex items-center gap-3 px-4 py-3.5 rounded-btn hover:bg-cui-err/5 transition-colors text-left"
        @click="startDelete"
      >
        <span
          class="w-9 h-9 rounded-full bg-cui-err/10 text-cui-err grid place-items-center shrink-0"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-2 14a2 2 0 01-2 2H9a2 2 0 01-2-2L5 6" />
            <path d="M10 11v6M14 11v6" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-err">Delete profile</span>
          <span class="block text-xs text-cui-mute mt-0.5"
            >Removes every measurement in it. Can't be undone.</span
          >
        </span>
      </button>
    </div>
  </AppBottomSheet>

  <!-- Rename sheet -->
  <AppBottomSheet v-model="showRename" title="Rename profile">
    <AppInput
      v-model="renameValue"
      label="Profile name"
      placeholder="e.g. Formal wear"
      autocomplete="off"
      @keydown.enter="submitRename"
    />
    <AppButton variant="primary" :loading="renaming" class="mt-4" @click="submitRename">
      Save name
    </AppButton>
  </AppBottomSheet>

  <!-- Delete confirm -->
  <ConfirmSheet
    v-model="showDeleteConfirm"
    title="Delete this profile?"
    body="Every measurement in it is removed. If it was your default, the next profile becomes default."
    confirm-label="Delete profile"
    variant="danger"
    :loading="deleting"
    @confirm="confirmDelete"
  />

  <!-- Create sheet -->
  <AppBottomSheet
    v-model="showCreate"
    title="New measurement profile"
    sub="Pick a unit now, every measurement in this profile uses it"
  >
    <AppInput
      v-model="newName"
      label="Profile name"
      placeholder="e.g. Formal wear, Pregnancy, Post-workout"
      autocomplete="off"
    />
    <div class="mt-4">
      <span class="block text-xs font-medium text-cui-body mb-1.5">Measurement unit</span>
      <div class="flex bg-cui-panel rounded-btn p-1">
        <button
          type="button"
          :class="[
            'flex-1 py-2.5 rounded-lg text-sm font-bold transition-colors',
            newUnit === 'cm' ? 'bg-white text-cui-accent shadow-sm' : 'text-cui-mute',
          ]"
          @click="newUnit = 'cm'"
        >
          Centimetres (cm)
        </button>
        <button
          type="button"
          :class="[
            'flex-1 py-2.5 rounded-lg text-sm font-bold transition-colors',
            newUnit === 'in' ? 'bg-white text-cui-accent shadow-sm' : 'text-cui-mute',
          ]"
          @click="newUnit = 'in'"
        >
          Inches (in)
        </button>
      </div>
      <p class="text-xs text-cui-mute mt-1.5">
        You can switch units later, values convert automatically.
      </p>
    </div>
    <AppButton variant="primary" :loading="creating" class="mt-4" @click="createProfile">
      Create profile
    </AppButton>
  </AppBottomSheet>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import MeasurementProfileCard from '@/components/domain/MeasurementProfileCard.vue';
import { useMeasurementsStore } from '@/stores/measurements';

const router = useRouter();
const store = useMeasurementsStore();

const showCreate = ref(false);
const newName = ref('Current');
const newUnit = ref<'cm' | 'in'>('cm');
const creating = ref(false);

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
  <TopBar title="Measurement profiles" back-fallback="/client/profile">
    <template #action>
      <button
        class="itta-top-bar-btn !bg-cui-accent !text-white"
        aria-label="New profile"
        @click="showCreate = true"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
    </template>
  </TopBar>

  <section class="px-5 pt-3 pb-2 bg-white">
    <p class="text-sm text-cui-body leading-relaxed">
      Save more than one profile, for example one for everyday wear and another for formal /
      shapewear fittings. Your default profile is auto-attached to every sew request.
    </p>
  </section>

  <section v-if="store.loading && !store.profiles.length" class="bg-white">
    <div
      v-for="i in 2"
      :key="`sk-${i}`"
      class="px-5 py-4 border-b border-cui-line"
    >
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

  <section v-else class="bg-white pb-8">
    <MeasurementProfileCard
      v-for="p in store.profiles"
      :key="p.id"
      :profile="p"
      @open="openProfile"
      @make-default="setAsDefault"
    />
  </section>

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

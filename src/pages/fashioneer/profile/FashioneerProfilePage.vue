<template>
  <q-page class="itta-page">
    <template v-if="!profile || loading">
      <div class="row justify-center q-my-xl">
        <q-spinner size="30px" color="primary" />
      </div>
    </template>
    <template v-else>
      <FashioneerProfileHeaderSection :profile="profile" @open-settings="showSettings = true" />
      <FashioneerProfileStatsSection :profile="profile" class="q-mt-sm" />
      <FashioneerProfileActionsSection :profile="profile" class="q-mt-sm" />
      <FashioneerProfileMeasurementsSection :profile="profile" class="q-mt-sm" />
      <FashioneerProfilePortfolioSection :profile="profile" class="q-mt-sm" />
      <FashioneerProfileDiscoverSection :profile="profile" class="q-mt-sm" />
    </template>
    <q-drawer
      v-model="showSettings"
      side="right"
      overlay
      :width="$q.screen.width"
      class="itta-settings-drawer"
    >
      <div class="itta-settings-drawer">
        <AppSettingsLinksSection @close="showSettings = false" />
      </div>
    </q-drawer>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import FashioneerProfileHeaderSection from 'src/pages/fashioneer/profile/components/FashioneerProfileHeaderSection.vue';
import FashioneerProfileStatsSection from 'src/pages/fashioneer/profile/components/FashioneerProfileStatsSection.vue';
import FashioneerProfileActionsSection from 'src/pages/fashioneer/profile/components/FashioneerProfileActionsSection.vue';
import FashioneerProfileMeasurementsSection from 'src/pages/fashioneer/profile/components/FashioneerProfileMeasurementsSection.vue';
import FashioneerProfilePortfolioSection from 'src/pages/fashioneer/profile/components/FashioneerProfilePortfolioSection.vue';
import FashioneerProfileDiscoverSection from 'src/pages/fashioneer/profile/components/FashioneerProfileDiscoverSection.vue';
import AppSettingsLinksSection from 'src/components/app/AppSettingsLinksSection.vue';
import { profileApi } from 'src/services/api/profileApi';
import { useRoute } from 'vue-router';
import { getAuthToken, useWatcher } from 'src/services/alova';
import { useAuthStore } from 'src/stores/auth-store';

const showSettings = ref(false);
const $q = useQuasar();
const route = useRoute();
const authStore = useAuthStore();
const profileId = computed(() => {
  const id = route.params.id;
  return typeof id === 'string' && id.length ? id : null;
});

const { data: profile, loading } = useWatcher(
  () => {
    if (profileId.value) return profileApi.fetchFashioneerProfile(profileId.value);
    else return profileApi.fetchCurrentFashioneerProfile(authStore.user?.id ?? '') as never;
  },
  [profileId, () => authStore.user?.id],
  {
    immediate: true,
    middleware: (_, next) => {
      console.log(profileId.value);
      if (!profileId.value && Boolean(getAuthToken()) && Boolean(authStore.user?.id)) return next();
      return Boolean(profileId.value) && next();
    },
  },
);

watch(
  profile,
  (nextProfile) => {
    if (nextProfile && authStore.isFashioneer) authStore.updateUser(nextProfile);
  },
  { immediate: true },
);
</script>

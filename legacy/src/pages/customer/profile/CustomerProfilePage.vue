<template>
  <q-page class="itta-page">
    <template v-if="loading">
      <div class="row justify-center q-my-xl">
        <q-spinner size="30px" color="primary" />
      </div>
    </template>
    <template v-else>
      <CustomerProfileHeaderSection :profile="profile" @open-settings="showSettings = true" />
      <CustomerProfileStatsSection class="q-mt-sm" />
      <CustomerProfileActionsSection class="q-mt-sm" />
      <CustomerProfileLibrarySection class="q-mt-sm" />
      <CustomerProfileServicesSection class="q-mt-sm" />
      <CustomerProfileMeasurementsSection class="q-mt-sm" />
      <CustomerProfileSavedDesignsSection class="q-mt-sm" />
      <CustomerProfileSavedFabricsSection class="q-mt-sm" />
      <CustomerProfileDiscoverSection class="q-mt-sm" />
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
import { useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import CustomerProfileHeaderSection from 'src/pages/customer/profile/components/CustomerProfileHeaderSection.vue';
import CustomerProfileStatsSection from 'src/pages/customer/profile/components/CustomerProfileStatsSection.vue';
import CustomerProfileLibrarySection from 'src/pages/customer/profile/components/CustomerProfileLibrarySection.vue';
import CustomerProfileServicesSection from 'src/pages/customer/profile/components/CustomerProfileServicesSection.vue';
import CustomerProfileActionsSection from 'src/pages/customer/profile/components/CustomerProfileActionsSection.vue';
import CustomerProfileMeasurementsSection from 'src/pages/customer/profile/components/CustomerProfileMeasurementsSection.vue';
import CustomerProfileSavedDesignsSection from 'src/pages/customer/profile/components/CustomerProfileSavedDesignsSection.vue';
import CustomerProfileSavedFabricsSection from 'src/pages/customer/profile/components/CustomerProfileSavedFabricsSection.vue';
import CustomerProfileDiscoverSection from 'src/pages/customer/profile/components/CustomerProfileDiscoverSection.vue';
import AppSettingsLinksSection from 'src/components/app/AppSettingsLinksSection.vue';
import { profileApi } from 'src/services/api/profileApi';
import { getAuthToken, useRequest, useWatcher } from 'src/services/alova';
import { useAuthStore } from 'src/stores/auth-store';

const showSettings = ref(false);
const $q = useQuasar();
const route = useRoute();
const authStore = useAuthStore();
const profileId = computed(() => {
  const id = route.params.id;
  return typeof id === 'string' && id.length ? id : null;
});

const { data: routeProfile, loading: routeProfileLoading } = useWatcher(
  () => profileApi.fetchCustomerProfile(profileId.value ?? ''),
  [profileId],
  {
    middleware: (_, next) => Boolean(profileId.value) && next(),
  },
);
const { data: currentProfile, loading: currentProfileLoading } = useRequest(
  profileApi.fetchCurrentCustomerProfile(),
  {
    middleware: (_, next) => !profileId.value && Boolean(getAuthToken()) && next(),
  },
);
const profile = computed(() => profileId.value ? routeProfile.value : currentProfile.value);
const loading = computed(() => profileId.value ? routeProfileLoading.value : currentProfileLoading.value);

watch(profile, (nextProfile) => {
  if (nextProfile) authStore.updateUser(nextProfile);
}, { immediate: true });
</script>

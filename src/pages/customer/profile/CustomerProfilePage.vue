<template>
  <q-page class="itta-page">
    <CustomerProfileHeaderSection @open-settings="showSettings = true" />
    <CustomerProfileStatsSection class="q-mt-sm" />
    <CustomerProfileActionsSection class="q-mt-sm" />
    <CustomerProfileLibrarySection class="q-mt-sm" />
    <CustomerProfileServicesSection class="q-mt-sm" />
    <CustomerProfileMeasurementsSection class="q-mt-sm" />
    <CustomerProfileSavedDesignsSection class="q-mt-sm" />
    <CustomerProfileSavedFabricsSection class="q-mt-sm" />
    <CustomerProfileDiscoverSection class="q-mt-sm" />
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
import { computed, ref } from 'vue';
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
import { authRequiredMiddleware, useWatcher } from 'src/services/alova';

const showSettings = ref(false);
const $q = useQuasar();
const route = useRoute();
const profileId = computed(() => String(route.params.id));

const { data: profile } = useWatcher(
  () => profileApi.fetchCustomerProfile(profileId.value),
  [profileId],
  {
    middleware: authRequiredMiddleware,
  },
);

console.log(profile.value);
</script>

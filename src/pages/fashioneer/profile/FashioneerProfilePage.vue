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
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import FashioneerProfileHeaderSection from 'src/pages/fashioneer/profile/components/FashioneerProfileHeaderSection.vue';
import FashioneerProfileStatsSection from 'src/pages/fashioneer/profile/components/FashioneerProfileStatsSection.vue';
import FashioneerProfileActionsSection from 'src/pages/fashioneer/profile/components/FashioneerProfileActionsSection.vue';
import FashioneerProfileMeasurementsSection from 'src/pages/fashioneer/profile/components/FashioneerProfileMeasurementsSection.vue';
import FashioneerProfilePortfolioSection from 'src/pages/fashioneer/profile/components/FashioneerProfilePortfolioSection.vue';
import FashioneerProfileDiscoverSection from 'src/pages/fashioneer/profile/components/FashioneerProfileDiscoverSection.vue';
import AppSettingsLinksSection from 'src/components/app/AppSettingsLinksSection.vue';
import { useRequest } from 'alova/client';
import { profileApi } from 'src/services/api/profileApi';
import { useRoute } from 'vue-router';

const showSettings = ref(false);
const $q = useQuasar();
const route = useRoute();

const { data: profile, loading } = useRequest(
  profileApi.fetchFashioneerProfile(String(route.params.id)),
  {
    // middleware: [passThroughMiddleware],
  },
);
</script>

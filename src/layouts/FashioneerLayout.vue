<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container :class="{ 'itta-page-container--nested': showNestedHeader }">
      <router-view />
    </q-page-container>
    <AppNestedHeader
      v-if="showNestedHeader"
      :title="nestedPageTitle"
      @back="handleBack"
    />
    <AppBottomNav v-if="showBottomNav" :items="navItems" />
  </q-layout>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppBottomNav from 'components/app/AppBottomNav.vue';
import AppNestedHeader from 'components/app/AppNestedHeader.vue';
import { fashioneerNavItems } from 'components/app/nav-items';
import { resolveNestedPageTitle } from 'components/app/nested-page-title';

const route = useRoute();
const router = useRouter();

const navItems = fashioneerNavItems;

const topLevelRoutes = [
  '/fashioneer',
  '/fashioneer/requests',
  '/fashioneer/jobs',
  '/fashioneer/listings',
  '/fashioneer/profile',
  '/fashioneer/notifications',
  '/fashioneer/measurements/lookup',
];

const showNestedHeader = computed(() => route.path.startsWith('/fashioneer/profile/'));
const showBottomNav = computed(() => topLevelRoutes.includes(route.path));
const nestedPageTitle = computed(() => resolveNestedPageTitle(route));

function handleBack() {
  router.back();
  if (router.options.history.state.back === null) {
    void router.replace('/fashioneer/profile');
  }
}
</script>

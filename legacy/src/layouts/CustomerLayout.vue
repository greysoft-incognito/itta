<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container :class="{ 'itta-page-container--nested': showNestedHeader }">
      <router-view />
    </q-page-container>
    <AppNestedHeader
      v-if="showNestedHeader"
      :title="nestedPageTitle"
      :action-label="headerActionLabel"
      @back="handleBack"
      @action="handleHeaderAction"
    />
    <AppBottomNav v-if="showBottomNav" :items="navItems" />
  </q-layout>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppBottomNav from 'components/app/AppBottomNav.vue';
import AppNestedHeader from 'components/app/AppNestedHeader.vue';
import { customerNavItems } from 'components/app/nav-items';
import { resolveNestedPageTitle } from 'components/app/nested-page-title';

const route = useRoute();
const router = useRouter();

const navItems = customerNavItems;

const topLevelRoutes = [
  '/customer',
  '/customer/sew-request',
  '/customer/requests',
  '/customer/jobs',
  '/customer/profile',
  '/customer/measurements',
];

const showNestedHeader = computed(() => route.path.startsWith('/customer/profile/'));
const showBottomNav = computed(() => topLevelRoutes.includes(route.path));
const nestedPageTitle = computed(() => resolveNestedPageTitle(route));
const headerActionLabel = computed(() =>
  route.path === '/customer/profile/dashboard' ? 'New request' : undefined
);

function handleBack() {
  router.back();
  if (router.options.history.state.back === null) {
    void router.replace('/customer/profile');
  }
}

function handleHeaderAction() {
  if (route.path === '/customer/profile/dashboard') {
    void router.push('/customer/profile/sew-request');
  }
}
</script>

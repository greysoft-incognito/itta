<template>
  <q-page class="itta-page">
    <section class="itta-section itta-section--tight">
      <q-list class="itta-settings-list">
        <q-item clickable @click="goToPersonalDetails">
          <q-item-section>
            <q-item-label>Personal details</q-item-label>
            <q-item-label caption>Name, gender, birthday, location</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="goToAccountInfo">
          <q-item-section>
            <q-item-label>Account info</q-item-label>
            <q-item-label caption>Email, phone</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="notify('Password & security coming soon')">
          <q-item-section>
            <q-item-label>Password & security</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="notify('Active sessions coming soon')">
          <q-item-section>
            <q-item-label>Active sessions</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="logout">
          <q-item-section>
            <q-item-label class="text-negative">Log out</q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </section>
  </q-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/stores/auth-store';
import { useUiStore } from 'src/stores/ui-store';

const router = useRouter();
const authStore = useAuthStore();
const uiStore = useUiStore();

const isCustomer = computed(() => authStore.role === 'customer');

function notify(message: string) {
  uiStore.pushToast(message, 'info');
}

function goToPersonalDetails() {
  if (isCustomer.value) {
    void router.push('/customer/profile/details');
    return;
  }
  notify('Personal details coming soon');
}

function goToAccountInfo() {
  if (isCustomer.value) {
    void router.push('/customer/profile/account-information');
    return;
  }
  notify('Account info coming soon');
}

function logout() {
  authStore.logout();
  void router.push('/auth/login');
}
</script>

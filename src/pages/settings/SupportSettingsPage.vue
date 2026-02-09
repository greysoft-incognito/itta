<template>
  <q-page class="itta-page">
    <section class="itta-section itta-section--tight">
      <q-list class="itta-settings-list">
        <q-item clickable @click="goToHelpCenter">
          <q-item-section>
            <q-item-label>Help center</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="goToSuggestion">
          <q-item-section>
            <q-item-label>Suggestion</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="notify('Report a problem coming soon')">
          <q-item-section>
            <q-item-label>Report a problem</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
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

function goToHelpCenter() {
  if (isCustomer.value) {
    void router.push('/customer/profile/help-center');
    return;
  }
  notify('Help center coming soon');
}

function goToSuggestion() {
  if (isCustomer.value) {
    void router.push('/customer/profile/suggestion');
    return;
  }
  notify('Suggestion coming soon');
}
</script>

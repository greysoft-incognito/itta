<template>
  <section class="itta-section itta-settings-panel q-mt-sm">
    <div class="itta-settings-title-wrap">
      <q-btn
        flat
        round
        dense
        icon="chevron_left"
        class="itta-settings-close-btn"
        aria-label="Close settings"
        @click="emit('close')"
      />
      <div class="text-subtitle1 text-weight-medium itta-settings-title">Settings</div>
      <div class="itta-settings-security-title">Your account is protected</div>
      <div class="itta-settings-security-text">
        We protect your personal information and keep it private, safe and secure
      </div>
    </div>

    <BaseCard ui-key="card:settings-main" class="itta-settings-card itta-settings-card--flush">
      <q-list class="itta-settings-list">
        <q-item class="itta-settings-item" clickable @click="goToProfile">
          <q-item-section>
            <q-item-label>Profile</q-item-label>
            <q-item-label caption>Personal details, account info, security</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>

        <q-item class="itta-settings-item" clickable @click="goToPreferences">
          <q-item-section>
            <q-item-label>Preferences</q-item-label>
            <q-item-label caption>Language, currency, units, theme</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>

        <q-item class="itta-settings-item" clickable @click="goToNotifications">
          <q-item-section>
            <q-item-label>Notifications</q-item-label>
            <q-item-label caption>Push, email, bid and job updates</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>
      </q-list>
    </BaseCard>

    <BaseCard ui-key="card:settings-support" class="itta-settings-card itta-settings-card--flush">
      <q-list class="itta-settings-list">
        <q-item class="itta-settings-item" clickable @click="goToHelpCenter">
          <q-item-section>
            <q-item-label>Help center</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>

        <q-item class="itta-settings-item" clickable @click="goToSuggestion">
          <q-item-section>
            <q-item-label>Suggestion</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>

        <q-item class="itta-settings-item" clickable @click="goToReportProblem">
          <q-item-section>
            <q-item-label>Report a problem</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>

        <q-item class="itta-settings-item" clickable @click="goToRateItta">
          <q-item-section>
            <q-item-label>Rate Itta</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>
      </q-list>
    </BaseCard>

    <BaseCard ui-key="card:settings-legal" class="itta-settings-card itta-settings-card--flush">
      <q-list class="itta-settings-list">
        <q-item class="itta-settings-item" clickable @click="goToTerms">
          <q-item-section>
            <q-item-label>Terms & conditions</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>

        <q-item class="itta-settings-item" clickable @click="goToPrivacy">
          <q-item-section>
            <q-item-label>Privacy policy</q-item-label>
          </q-item-section>
          <q-item-section side><q-icon name="chevron_right" class="itta-settings-chevron" /></q-item-section>
        </q-item>

        <q-item class="itta-settings-item">
          <q-item-section>
            <q-item-label>Version</q-item-label>
          </q-item-section>
          <q-item-section side class="itta-settings-value">
            0.0.1
          </q-item-section>
        </q-item>
      </q-list>
    </BaseCard>

    <div class="itta-settings-signout-wrap">
      <BaseButton class="full-width itta-settings-signout" label="Sign out" type="text" @click="logout" />
    </div>

    <div class="itta-settings-footer">
      <div class="itta-settings-logo-wrap">
        <q-img src="~assets/logo.png" class="itta-settings-logo" fit="contain" />
      </div>
      <div class="text-caption text-grey-7">Version 0.0.1</div>
      <div class="text-caption text-grey-7">2025-2026 itta.com</div>
      <div class="text-caption text-grey-7">All right reserved</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/stores/auth-store';
import BaseCard from 'components/base/BaseCard.vue';
import BaseButton from 'components/base/BaseButton.vue';

const emit = defineEmits<{ (e: 'close'): void }>();

const router = useRouter();
const authStore = useAuthStore();

const basePath = computed(() =>
  authStore.role === 'customer' ? '/customer/profile' : '/fashioneer/profile'
);

function goToProfile() {
  void router.push(`${basePath.value}/settings`);
}

function goToPreferences() {
  void router.push(`${basePath.value}/settings/preferences`);
}

function goToNotifications() {
  void router.push(`${basePath.value}/settings/notifications`);
}

function goToHelpCenter() {
  void router.push(`${basePath.value}/settings/help-center`);
}

function goToSuggestion() {
  void router.push(`${basePath.value}/settings/suggestion`);
}

function goToReportProblem() {
  void router.push(`${basePath.value}/settings/report-problem`);
}

function goToRateItta() {
  void router.push(`${basePath.value}/settings/rate-itta`);
}

function goToTerms() {
  void router.push(`${basePath.value}/settings/terms`);
}

function goToPrivacy() {
  void router.push(`${basePath.value}/settings/privacy`);
}

function logout() {
  authStore.logout();
  void router.push('/auth/login');
}
</script>

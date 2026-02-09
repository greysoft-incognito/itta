<template>
  <q-page class="itta-page">
    <section class="itta-section itta-section--tight">
      <q-list class="itta-settings-list">
        <q-item clickable @click="notify('Language selection coming soon')">
          <q-item-section>
            <q-item-label>Language</q-item-label>
          </q-item-section>
          <q-item-section side class="itta-settings-value">English</q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="notify('Currency selection coming soon')">
          <q-item-section>
            <q-item-label>Currency</q-item-label>
          </q-item-section>
          <q-item-section side class="itta-settings-value">NGN</q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="notify('Measurement units coming soon')">
          <q-item-section>
            <q-item-label>Measurement units</q-item-label>
          </q-item-section>
          <q-item-section side class="itta-settings-value">CM</q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="notify('Theme settings coming soon')">
          <q-item-section>
            <q-item-label>Theme</q-item-label>
          </q-item-section>
          <q-item-section side class="itta-settings-value">Light</q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
      </q-list>
    </section>
  </q-page>
</template>

<script setup lang="ts">
import { useUiStore } from 'src/stores/ui-store';

const uiStore = useUiStore();

function notify(message: string) {
  uiStore.pushToast(message, 'info');
}
</script>

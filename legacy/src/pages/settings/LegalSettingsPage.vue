<template>
  <q-page class="itta-page">
    <section class="itta-section itta-section--tight">
      <q-list class="itta-settings-list">
        <q-item clickable @click="notify('Terms & conditions coming soon')">
          <q-item-section>
            <q-item-label>Terms & conditions</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
        <q-item clickable @click="notify('Privacy policy coming soon')">
          <q-item-section>
            <q-item-label>Privacy policy</q-item-label>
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
import { useUiStore } from 'src/stores/ui-store';

const uiStore = useUiStore();

function notify(message: string) {
  uiStore.pushToast(message, 'info');
}
</script>

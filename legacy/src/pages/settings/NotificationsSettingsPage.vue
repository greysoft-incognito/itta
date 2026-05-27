<template>
  <q-page class="itta-page">
    <section class="itta-section itta-section--tight">
      <q-list class="itta-settings-list">
        <q-item>
          <q-item-section>
            <q-item-label>Push notifications</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-toggle v-model="notifyPush" />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-item-label>Email notifications</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-toggle v-model="notifyEmail" />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-item-label>Bid & job updates</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-toggle v-model="notifyJobs" />
          </q-item-section>
        </q-item>
      </q-list>
    </section>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const notifyPush = ref(true);
const notifyEmail = ref(true);
const notifyJobs = ref(true);
</script>

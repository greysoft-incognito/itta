<template>
  <section class="itta-section">
    <ProfileCard v-if="profile" :profile="profile" tagline="Fashioneer" />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ProfileCard from 'components/domain/ProfileCard.vue';
import { useAuthStore } from 'src/stores/auth-store';

const authStore = useAuthStore();

const profile = computed(() => authStore.user);
</script>

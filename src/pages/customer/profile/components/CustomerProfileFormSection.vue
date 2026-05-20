<template>
  <section class="itta-section">
    <div class="text-subtitle1 text-weight-medium">My profile</div>
    <div class="q-mt-md q-gutter-sm">
      <BaseInput v-model="name" label="Full name" />
      <BaseInput v-model="location" label="Location" />
      <BaseButton label="Save changes" />
      <BaseButton type="ghost" label="Log out" @click="logout" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseInput from 'components/base/BaseInput.vue';
import { useAuthStore } from 'src/stores/auth-store';

const authStore = useAuthStore();
const router = useRouter();

const name = ref(authStore.user?.name ?? '');
const location = ref(authStore.user?.location ?? '');

function logout() {
  authStore.logout();
  void router.push('/');
}
</script>

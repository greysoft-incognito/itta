<template>
  <BaseCard ui-key="card:profile-actions">
    <div class="row q-gutter-sm">
      <BaseButton label="Open Requests" type="primary" @click="goToRequests" />
      <BaseButton label="View Dashboard" type="ghost" @click="goToDashboard" />
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import type { FashioneerProfile } from 'src/types/domain';

const { profile } = defineProps<{
  profile: FashioneerProfile;
}>();

const router = useRouter();

function goToRequests() {
  void router.push(`/fashioneer/profile/requests?fashioneerId=${profile.id}`);
}

function goToDashboard() {
  void router.push(`/fashioneer/profile/dashboard?fashioneerId=${profile.id}`);
}
</script>

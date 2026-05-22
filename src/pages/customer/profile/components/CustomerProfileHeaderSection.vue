<template>
  <BaseCard ui-key="card:profile-header">
    <div class="row items-center justify-between">
      <div class="row items-center q-gutter-sm">
        <q-avatar size="52px" color="grey-3" text-color="primary">
          {{ initials }}
        </q-avatar>
        <div>
          <q-btn flat no-caps class="q-pa-none" @click="openProfileDetails">
            <div class="text-subtitle1 text-weight-medium">{{ name }}</div>
          </q-btn>
          <div class="text-caption text-grey-7">Sewee - {{ location || '--' }}</div>
        </div>
      </div>
      <q-btn flat dense round icon="settings" @click="openSettings" />
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import BaseCard from 'components/base/BaseCard.vue';
import { useAuthStore } from 'src/stores/auth-store';
import type { CustomerProfile } from 'src/types/domain';

const emit = defineEmits<{ (e: 'open-settings'): void }>();

const { profile: profileProp = null } = defineProps<{
  profile?: CustomerProfile | null;
}>();

const router = useRouter();
const authStore = useAuthStore();

const profile = computed(() => profileProp ?? authStore.user);
const name = computed(() => profile.value?.name ?? 'Itta User');
const location = computed(() => profile.value?.location ?? '');
const initials = computed(() =>
  name.value
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
);

function openSettings() {
  emit('open-settings');
}

function openProfileDetails() {
  void router.push('/customer/profile/details');
}
</script>

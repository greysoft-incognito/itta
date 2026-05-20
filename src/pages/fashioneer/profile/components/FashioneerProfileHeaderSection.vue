<template>
  <BaseCard ui-key="card:profile-header">
    <div class="row items-center justify-between">
      <div class="row items-center q-gutter-sm">
        <q-avatar size="52px" color="grey-3" text-color="primary">
          {{ initials }}
        </q-avatar>
        <div>
          <div class="text-subtitle1 text-weight-medium">{{ name }}</div>
          <div class="text-caption text-grey-7">Fashioneer · {{ profile?.location || '—' }}</div>
        </div>
      </div>
      <q-btn flat dense round icon="settings" @click="openSettings" />
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from 'components/base/BaseCard.vue';
import type { FashioneerProfile } from 'src/types/domain';

const emit = defineEmits<{ (e: 'open-settings'): void }>();

const { profile } = defineProps<{
  profile: FashioneerProfile;
}>();

const name = computed(() => profile?.name ?? 'Itta User');
const initials = computed(() =>
  name.value
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join(''),
);

function openSettings() {
  emit('open-settings');
}
</script>

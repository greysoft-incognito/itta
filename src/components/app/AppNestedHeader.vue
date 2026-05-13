<template>
  <div class="itta-nested-header-sticky">
    <div class="itta-nested-header" data-ui="header:nested">
      <AppBackButton @click="$emit('back')" />
      <div class="itta-nested-header__title ellipsis">{{ title }}</div>
      <q-btn
        v-if="actionLabel"
        flat
        dense
        class="itta-nested-header__action"
        :label="actionLabel"
        @click="$emit('action')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import AppBackButton from 'components/app/AppBackButton.vue';

interface Props {
  title: string;
  actionLabel?: string | undefined;
}

defineProps<Props>();
defineEmits<{ (e: 'back'): void; (e: 'action'): void }>();
</script>

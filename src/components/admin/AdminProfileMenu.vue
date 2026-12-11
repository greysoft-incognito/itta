<script setup lang="ts">
// Menu an admin's Profile tab opens instead of navigating: their own profile or the admin dashboard.
import { useRouter } from 'vue-router';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';

const props = defineProps<{ profileTo: string }>();
const open = defineModel<boolean>({ required: true });
const router = useRouter();

const items = [
  {
    label: 'My profile',
    sub: 'Your account and settings',
    icon: 'ri-user-3-line',
    to: props.profileTo,
  },
  {
    label: 'Admin dashboard',
    sub: 'Platform stats and history',
    icon: 'ri-dashboard-3-line',
    to: '/admin',
  },
];

async function go(to: string): Promise<void> {
  open.value = false;
  await router.push(to);
}
</script>

<template>
  <AppBottomSheet v-model="open" title="Menu">
    <div class="space-y-2">
      <button
        v-for="item in items"
        :key="item.to"
        class="w-full flex items-center gap-3 p-3 rounded-xl bg-cui-panel text-left"
        @click="go(item.to)"
      >
        <span class="w-10 h-10 rounded-full bg-white grid place-items-center shrink-0">
          <i :class="[item.icon, 'text-xl text-cui-ink']" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm font-bold text-cui-ink">{{ item.label }}</span>
          <span class="block text-xs text-cui-mute">{{ item.sub }}</span>
        </span>
        <i class="ri-arrow-right-s-line text-xl text-cui-mute" />
      </button>
    </div>
  </AppBottomSheet>
</template>

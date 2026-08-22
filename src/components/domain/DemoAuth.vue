<template>
  <!-- Demo quick-login, quiet row, two pills. -->
  <section class="px-5 pt-5 pb-1">
    <div class="flex items-center gap-2 px-1 mb-2">
      <span
        class="text-[10px] leading-4 font-medium tracking-[0.2em] text-cui-accent-deep bg-cui-accent/10 px-2 py-0.5 rounded-md"
      >
        DEMO
      </span>
      <span class="text-[11px] text-cui-mute font-semibold">One-tap demo accounts</span>
    </div>
    <div class="grid grid-cols-5 gap-2">
      <button
        v-for="account in accounts"
        :key="account.email"
        type="button"
        :disabled="!!demoLoading || loading"
        :class="[
          'px-2 py-3 rounded-btn text-xs font-bold border border-cui-accent bg-cui-accent/10 text-cui-accent-deep hover:bg-cui-accent hover:text-white transition-colors flex items-center justify-center gap-1',
          demoLoading === account.role && 'opacity-60',
        ]"
        @click="$emit('login', account)"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-cui-accent" />
        {{ demoLoading === account.role ? '…' : account.label }}
      </button>
    </div>
  </section>

  <!-- Divider -->
  <div class="flex items-center gap-3 px-5 my-5">
    <div class="flex-1 h-px bg-cui-line" />
    <span class="text-[10px] text-cui-mute font-bold tracking-[0.2em]">OR LOG IN</span>
    <div class="flex-1 h-px bg-cui-line" />
  </div>
</template>

<script setup lang="ts">
import type { UserRole } from '@/types/domain';

const accounts = [
  { email: 'client@itta.demo.ng', password: 'password', role: 'client', label: 'Client' },
  { email: 'tailor@itta.demo.ng', password: 'password', role: 'tailor', label: 'Tailor' },
  { email: 'seller@itta.demo.ng', password: 'password', role: 'seller', label: 'Seller' },
  { email: 'curator@itta.demo.ng', password: 'password', role: 'curator', label: 'Curator' },
  { email: 'superadmin@itta.demo.ng', password: 'password', role: 'client', label: 'Admin' },
] as const;

// Derived from UserRole rather than re-listing it: the hardcoded union went
// stale the moment a fifth role landed. 'admin' isn't a UserRole (it's a
// host-level capability), so it stays spelled out.
const { loading, demoLoading } = defineProps<{
  loading?: boolean;
  demoLoading?: UserRole | 'admin' | null;
}>();

defineEmits<{
  (name: 'login', account: (typeof accounts)[number]): void;
}>();
</script>

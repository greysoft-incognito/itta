<template>
  <!-- Demo quick-login, quiet row, two pills. -->
  <section class="px-5 pt-5 pb-1">
    <div class="flex items-center gap-2 mb-2 px-1">
      <span
        class="text-[9px] font-extrabold tracking-[0.2em] text-gold-dark bg-gold-light px-2 py-0.5 rounded-md"
      >
        DEMO
      </span>
      <span class="text-[11px] text-ink-3 font-semibold">One-tap demo accounts</span>
    </div>
    <div class="grid grid-cols-5 gap-2">
      <button
        type="button"
        :disabled="!!demoLoading || loading"
        :key="account.email"
        v-for="account in accounts"
        :class="[
          'px-2 py-3 rounded-btn text-[11px] font-bold border-[1.5px] border-gold bg-gold text-navy-1 hover:bg-gold-dark hover:text-white hover:border-gold-dark transition-colors flex items-center justify-center gap-1',
          demoLoading === account.role && 'opacity-60',
        ]"
        @click="$emit('login', account)"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-navy-1" />
        {{ demoLoading === account.role ? '…' : account.label }}
      </button>
    </div>
  </section>

  <!-- Divider -->
  <div class="flex items-center gap-3 px-5 my-5">
    <div class="flex-1 h-px bg-line" />
    <span class="text-[10px] text-ink-3 font-bold tracking-[0.2em]">OR LOG IN</span>
    <div class="flex-1 h-px bg-line" />
  </div>
</template>

<script setup lang="ts">
const accounts = [
  { email: 'client@itta.demo.ng', password: 'password', role: 'client', label: 'Client' },
  { email: 'creator@itta.demo.ng', password: 'password', role: 'creator', label: 'Creator' },
  { email: 'seller@itta.demo.ng', password: 'password', role: 'seller', label: 'Seller' },
  { email: 'curator@itta.demo.ng', password: 'password', role: 'curator', label: 'Curator' },
  { email: 'superadmin@itta.demo.ng', password: 'password', role: 'client', label: 'Admin' },
] as const;

const { loading, demoLoading } = defineProps<{
  loading?: boolean;
  demoLoading?: 'creator' | 'client' | 'seller' | 'curator' | 'admin' | null;
}>();

defineEmits<{
  (name: 'login', account: (typeof accounts)[number]): void;
}>();
</script>

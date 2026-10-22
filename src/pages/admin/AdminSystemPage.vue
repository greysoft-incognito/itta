<script setup lang="ts">
// Configuration & tooling: one card per System section the operator may open
// (the list is shared with the sidebar, see utils/admin-system).
import { computed } from 'vue';
import { useAdminStore } from '@/stores/admin';
import { visibleSystemSections } from '@/utils/admin-system';

const admin = useAdminStore();

const sections = computed(() => visibleSystemSections(admin.can));
</script>

<template>
  <section class="px-8 py-6 max-w-5xl mx-auto">
    <div class="mb-6">
      <h1 class="font-display text-2xl font-bold text-navy-1">System</h1>
      <p class="text-sm text-ink-3 mt-0.5">Configuration & tools.</p>
    </div>

    <div class="grid grid-cols-2 xl:grid-cols-3 gap-4">
      <RouterLink
        v-for="section in sections"
        :key="section.to"
        :to="section.to"
        class="group bg-white border border-line rounded-card p-5 flex items-start gap-4 hover:border-navy-1/40 hover:shadow-sm transition"
      >
        <span
          class="w-11 h-11 rounded-xl bg-warm grid place-items-center text-navy-1 shrink-0 group-hover:bg-gold"
        >
          <i :class="[section.icon, 'text-xl']" />
        </span>
        <span class="min-w-0">
          <span class="block font-bold text-ink-1">{{ section.label }}</span>
          <span class="block text-sm text-ink-3 mt-0.5">{{ section.description }}</span>
        </span>
      </RouterLink>
    </div>
  </section>
</template>

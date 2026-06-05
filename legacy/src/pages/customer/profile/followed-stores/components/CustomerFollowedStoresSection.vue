<template>
  <section class="itta-section">
    <BaseCard ui-key="card:followed-stores">
      <div class="text-caption text-grey-7">
        Stores you follow for style drops and ready-made collections.
      </div>
      <div class="q-mt-sm">
        <div v-for="(store, index) in stores" :key="store.id">
          <div class="row items-center justify-between q-py-sm">
            <div class="row items-center q-gutter-sm">
              <q-avatar color="grey-3" text-color="dark" size="36px">
                {{ store.initials }}
              </q-avatar>
              <div>
                <div class="text-body2 text-weight-medium">{{ store.name }}</div>
                <div class="text-caption text-grey-7">
                  {{ store.category }} · {{ store.location }}
                </div>
              </div>
            </div>
            <BaseButton type="text" label="Browse" @click="browseStore(store.name)" />
          </div>
          <q-separator v-if="index < stores.length - 1" />
        </div>
      </div>
    </BaseCard>
  </section>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';

const router = useRouter();

const stores = [
  {
    id: 'st-001',
    initials: 'AF',
    name: 'Ariya Fabrics',
    category: 'Premium Fabrics',
    location: 'Lagos',
  },
  {
    id: 'st-002',
    initials: 'TB',
    name: 'Tailor Base',
    category: 'Ready-to-wear',
    location: 'Abuja',
  },
  { id: 'st-003', initials: 'CL', name: 'City Loom', category: 'Casual Wear', location: 'Ibadan' },
  {
    id: 'st-004',
    initials: 'HL',
    name: 'Heritage Line',
    category: 'Traditional',
    location: 'Port Harcourt',
  },
  { id: 'st-005', initials: 'KK', name: 'Kid Kulture', category: 'Kids', location: 'Enugu' },
];

function browseStore(storeName: string) {
  void router.push({ path: '/customer/profile/designs', query: { store: storeName } });
}
</script>

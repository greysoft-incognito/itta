<template>
  <section class="itta-section">
    <BaseCard ui-key="card:followed-fashioneers">
      <div class="text-caption text-grey-7">
        Fashioneers you follow for updates, bids, and portfolio drops.
      </div>
      <div class="q-mt-sm">
        <div v-for="(person, index) in fashioneers" :key="person.id">
          <div class="row items-center justify-between q-py-sm">
            <div class="row items-center q-gutter-sm">
              <q-avatar color="grey-3" text-color="dark" size="36px">
                {{ person.initials }}
              </q-avatar>
              <div>
                <div class="text-body2 text-weight-medium">{{ person.name }}</div>
                <div class="text-caption text-grey-7">
                  {{ person.specialty }} · {{ person.location }} · {{ person.rating }}
                </div>
              </div>
            </div>
            <BaseButton type="text" label="Request" @click="startRequest" />
          </div>
          <q-separator v-if="index < fashioneers.length - 1" />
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

const fashioneers = [
  { id: 'fa-001', initials: 'EA', name: 'Esther Adebayo', specialty: 'Traditional', location: 'Lagos', rating: '4.9' },
  { id: 'fa-002', initials: 'KA', name: 'Kelechi Anozie', specialty: 'Kaftan & Suits', location: 'Abuja', rating: '4.8' },
  { id: 'fa-003', initials: 'RA', name: 'Reni Akin', specialty: 'Bridal', location: 'Ibadan', rating: '4.7' },
  { id: 'fa-004', initials: 'NI', name: 'Nene Ibe', specialty: 'Corporate', location: 'Port Harcourt', rating: '4.8' },
];

function startRequest() {
  void router.push('/customer/profile/sew-request');
}
</script>

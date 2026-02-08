<template>
  <section class="itta-section">
    <BaseCard ui-key="card:saved-overview">
      <div class="row q-col-gutter-sm">
        <div class="col-6">
          <div class="itta-dashboard-kpi">
            <div class="text-caption text-grey-7">Saved designs</div>
            <div class="text-subtitle1 text-weight-medium">{{ savedDesigns.length }}</div>
            <BaseButton class="q-mt-xs" type="text" label="Open designs" @click="openDesigns" />
          </div>
        </div>
        <div class="col-6">
          <div class="itta-dashboard-kpi">
            <div class="text-caption text-grey-7">Saved fabrics</div>
            <div class="text-subtitle1 text-weight-medium">{{ savedFabrics.length }}</div>
            <BaseButton class="q-mt-xs" type="text" label="Open fabrics" @click="openFabrics" />
          </div>
        </div>
      </div>
    </BaseCard>

    <BaseCard class="q-mt-sm" title="Recent saved designs" ui-key="card:saved-design-preview">
      <div class="row q-col-gutter-sm">
        <div v-for="design in savedDesignPreview" :key="design.id" class="col-6">
          <q-img
            :src="design.imageUrl"
            ratio="1"
            class="itta-thumb"
            @click="openDesignDetail(design.id)"
          />
          <div class="text-caption text-weight-medium q-mt-xs ellipsis">{{ design.title }}</div>
        </div>
      </div>
    </BaseCard>

    <BaseCard class="q-mt-sm" title="Recent saved fabrics" ui-key="card:saved-fabric-preview">
      <div class="row q-col-gutter-sm">
        <div v-for="fabric in savedFabricPreview" :key="fabric.id" class="col-6">
          <q-img :src="fabric.imageUrl" ratio="1" class="itta-thumb" />
          <div class="text-caption text-weight-medium q-mt-xs ellipsis">{{ fabric.name }}</div>
        </div>
      </div>
    </BaseCard>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import { useDesignsStore } from 'src/stores/designs-store';
import { useFabricsStore } from 'src/stores/fabrics-store';

const router = useRouter();
const designsStore = useDesignsStore();
const fabricsStore = useFabricsStore();

const savedDesigns = computed(() =>
  designsStore.items.filter((item) => item.isBookmarked)
);
const savedFabrics = computed(() =>
  fabricsStore.items.filter((item) => item.isBookmarked)
);

const savedDesignPreview = computed(() => {
  if (savedDesigns.value.length > 0) return savedDesigns.value.slice(0, 4);
  return designsStore.items.slice(0, 4);
});
const savedFabricPreview = computed(() => {
  if (savedFabrics.value.length > 0) return savedFabrics.value.slice(0, 4);
  return fabricsStore.items.slice(0, 4);
});

function openDesigns() {
  void router.push('/customer/profile/designs');
}

function openFabrics() {
  void router.push('/customer/profile/fabrics');
}

function openDesignDetail(id: string) {
  void router.push(`/customer/profile/designs/${id}`);
}
</script>

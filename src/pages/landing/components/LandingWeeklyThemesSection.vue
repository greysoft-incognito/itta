<template>
  <section class="itta-section itta-home-rail-section">
    <div class="itta-section-head">
      <div>
        <div class="itta-section-kicker">Merch drops</div>
        <div class="text-h6 text-weight-bold">Weekly style themes</div>
        <div class="text-body2 text-grey-7">
          Editorial-style groupings that make the home page feel merchandised, not just listed.
        </div>
      </div>
      <BaseButton type="text" label="Browse looks" to="/marketplace" />
    </div>
    <div class="itta-rail-wrap">
      <div class="row no-wrap scroll q-gutter-sm q-mt-sm itta-rail">
        <BaseCard
          v-for="theme in themes"
          :key="theme.title"
          ui-key="card:theme"
          class="itta-rail-card itta-rail-card--theme"
        >
          <q-img :src="theme.image" ratio="16/9" class="itta-rail-image" />
          <div class="text-body2 text-weight-medium q-mt-sm">{{ theme.title }}</div>
          <div class="text-caption text-grey-7">{{ theme.subtitle }}</div>
        </BaseCard>
      </div>
      <div class="itta-rail-arrow">
        <q-icon name="chevron_right" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';

const themes = [
  {
    title: 'City Weekend',
    subtitle: 'Relaxed fits, low-friction tailoring, easy color stories.',
    image: 'https://picsum.photos/id/1060/600/400',
  },
  {
    title: 'Bridal Modern',
    subtitle: 'Statement lace, sleek shaping, and polished finishing.',
    image: 'https://picsum.photos/id/1027/600/400',
  },
  {
    title: 'Corporate Clean',
    subtitle: 'Sharp minimal sets built for repeat wear and confident fit.',
    image: 'https://picsum.photos/id/1033/600/400',
  },
];
</script>

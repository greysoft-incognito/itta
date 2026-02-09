<template>
  <section class="itta-section itta-split-banner">
    <div class="row items-stretch no-wrap">
      <div class="itta-feature-title-wrap">
        <div class="itta-feature-title">Flash Features</div>
      </div>

      <div class="itta-feature-carousel-wrap">
        <q-carousel
          v-model="slide"
          vertical
          animated
          infinite
          :autoplay="2600"
          transition-next="slide-up"
          transition-prev="slide-down"
          height="52px"
          class="itta-feature-carousel"
        >
          <q-carousel-slide
            v-for="item in features"
            :key="item.name"
            :name="item.name"
            class="itta-feature-slide"
          >
            <div class="itta-feature-card" :style="{ '--feature-accent': item.accent }">
              <div class="itta-feature-icon">
                <q-icon :name="item.icon" size="13px" />
              </div>
              <div class="itta-feature-content">
                <div class="itta-feature-name">{{ item.label }}</div>
                <div class="itta-feature-text">{{ item.text }}</div>
              </div>
            </div>
          </q-carousel-slide>
        </q-carousel>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const features = [
  {
    name: 'measurement',
    label: 'Measurement Code',
    text: 'Save once, reuse every request',
    icon: 'straighten',
    accent: '#14532d',
  },
  {
    name: 'bidding',
    label: 'Transparent Bids',
    text: 'Compare quotes and delivery fast',
    icon: 'gavel',
    accent: '#1d4ed8',
  },
  {
    name: 'tracking',
    label: 'Progress Tracking',
    text: 'See each stage until final delivery',
    icon: 'monitoring',
    accent: '#b45309',
  },
];

const slide = ref(features[0]?.name ?? 'measurement');
</script>

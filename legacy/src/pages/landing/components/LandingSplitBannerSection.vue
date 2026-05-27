<template>
  <section class="itta-section itta-split-banner">
    <div class="itta-split-banner__grid">
      <div class="itta-split-banner__main">
        <div class="itta-feature-title-wrap">
          <div class="itta-feature-title">Flash Perks</div>
          <div class="itta-feature-subtitle">
            What makes this marketplace work like a service product.
          </div>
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
            height="70px"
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

      <div class="itta-split-banner__deal">
        <div class="itta-split-banner__deal-kicker">New-account boost</div>
        <div class="itta-split-banner__deal-title">
          Set your measurement code once, then move faster on every request.
        </div>
        <div class="itta-split-banner__deal-copy">
          The commerce layer gets attention, but the real hook is reduced friction from discovery to delivery.
        </div>
        <div class="itta-split-banner__deal-tags">
          <span>Fewer back-and-forths</span>
          <span>Cleaner briefs</span>
          <span>Faster quoting</span>
        </div>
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
  {
    name: 'fabric',
    label: 'Fabric Attachments',
    text: 'Link market items and reference swatches in one place',
    icon: 'style',
    accent: '#c2410c',
  },
];

const slide = ref(features[0]?.name ?? 'measurement');
</script>

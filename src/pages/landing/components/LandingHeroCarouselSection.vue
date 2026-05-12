<template>
  <section class="itta-section itta-section--hero-carousel">
    <q-carousel
      v-model="slide"
      swipeable
      animated
      infinite
      navigation
      navigation-position="bottom"
      navigation-icon="fiber_manual_record"
      transition-prev="slide-right"
      transition-next="slide-left"
      :autoplay="5000"
      height="430px"
      class="itta-hero-carousel"
    >
      <q-carousel-slide v-for="item in slides" :key="item.name" :name="item.name">
        <div class="itta-hero-slide row items-center q-col-gutter-md">
          <div class="col-12 col-md-7">
            <div class="itta-hero-kicker">{{ item.kicker }}</div>
            <div class="itta-hero-headline">
              {{ item.title }}
            </div>
            <div class="itta-hero-copy q-mt-sm">
              {{ item.subtitle }}
            </div>
            <div class="itta-hero-pills">
              <q-chip
                v-for="perk in item.perks"
                :key="perk"
                dense
                class="itta-hero-pill"
              >
                {{ perk }}
              </q-chip>
            </div>
            <div class="row q-gutter-sm q-mt-lg">
              <BaseButton type="primary" :label="item.cta" :to="item.to" />
              <BaseButton type="ghost" :label="item.secondaryCta" :to="item.secondaryTo" />
            </div>
            <div class="itta-hero-stats">
              <div v-for="stat in item.stats" :key="stat.label" class="itta-hero-stat">
                <div class="itta-hero-stat__value">{{ stat.value }}</div>
                <div class="itta-hero-stat__label">{{ stat.label }}</div>
              </div>
            </div>
          </div>
          <div class="col-12 col-md-5">
            <div class="itta-hero-visual">
              <div class="itta-hero-floating-card itta-hero-floating-card--top">
                <div class="itta-hero-floating-card__label">Starting from</div>
                <div class="itta-hero-floating-card__value">{{ item.priceNote }}</div>
              </div>
              <q-img :src="item.image" ratio="4/5" class="itta-hero-image" />
              <div class="itta-hero-floating-card itta-hero-floating-card--bottom">
                <div class="itta-hero-floating-card__label">Proof of service</div>
                <div class="itta-hero-floating-card__value">{{ item.serviceNote }}</div>
              </div>
            </div>
          </div>
        </div>
      </q-carousel-slide>
    </q-carousel>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import BaseButton from 'components/base/BaseButton.vue';

const slide = ref('designs');
const slides = [
  {
    name: 'designs',
    kicker: 'Fashion feed',
    title: 'Shop the looks people are saving, then turn any one into a custom request.',
    subtitle:
      'Mix discovery with service. Browse marketplace-ready pieces, shortlist fabrics, and move into tailored production without leaving the app.',
    cta: 'Browse designs',
    to: '/marketplace',
    secondaryCta: 'Open fabric market',
    secondaryTo: '/fabrics',
    priceNote: 'N 18k to N 120k',
    serviceNote: 'Bids, fittings, and updates live in one flow',
    perks: ['Hot styles', 'Tailor-ready', 'Save to request'],
    stats: [
      { value: '12k+', label: 'Looks browsed weekly' },
      { value: '24h', label: 'Average first bid window' },
      { value: '4.8/5', label: 'Top maker ratings' },
    ],
    image: 'https://picsum.photos/id/1011/900/1100',
  },
  {
    name: 'fabrics',
    kicker: 'Fabric market',
    title: 'Source bold Ankara, premium lace, or everyday cotton without breaking the request flow.',
    subtitle:
      'Attach a fabric tag directly to a sew request, let a fashioneer source it, or use the fabric market as your discovery layer.',
    cta: 'View fabrics',
    to: '/fabrics',
    secondaryCta: 'Start a request',
    secondaryTo: '/auth/register',
    priceNote: 'N 6k per unit upward',
    serviceNote: 'Attach tags directly to your order brief',
    perks: ['Fabric tags', 'Ready to attach', 'Source with confidence'],
    stats: [
      { value: '300+', label: 'Saved fabric references' },
      { value: '2x', label: 'Faster sourcing with tags' },
      { value: '1 click', label: 'Attach to request' },
    ],
    image: 'https://picsum.photos/id/1021/900/1100',
  },
  {
    name: 'service',
    kicker: 'Service pipeline',
    title: 'Upload a reference, compare bids, and track progress like a real production order.',
    subtitle:
      'Itta is not just another catalog. It is a managed service layer for custom tailoring with measurements, quotes, and updates built in.',
    cta: 'Join as customer',
    to: '/auth/register',
    secondaryCta: 'Join as fashioneer',
    secondaryTo: '/auth/register',
    priceNote: 'Transparent budgets before you commit',
    serviceNote: 'Measurement codes and timeline tracking included',
    perks: ['Custom only', 'Bid comparison', 'Progress tracking'],
    stats: [
      { value: '3 steps', label: 'From inspiration to live request' },
      { value: '1 code', label: 'Reuse saved measurements' },
      { value: 'End-to-end', label: 'Tracked from quote to delivery' },
    ],
    image: 'https://picsum.photos/id/1050/900/1100',
  },
];
</script>

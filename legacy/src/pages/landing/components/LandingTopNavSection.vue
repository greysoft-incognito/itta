<template>
  <section class="itta-section itta-topnav itta-topnav--commerce">
    <div class="itta-topnav__promo">
      <div class="itta-topnav__promo-badge">Style marketplace</div>
      <div class="itta-topnav__promo-text">
        Custom outfits, fabrics, and trusted fashioneers in one conversion-friendly feed.
      </div>
      <div class="itta-topnav__promo-meta">
        <span>Fast bids</span>
        <span>Verified makers</span>
        <span>Tracked delivery</span>
      </div>
    </div>

    <div class="itta-topnav__main">
      <div class="itta-topnav__brand-row">
        <div class="itta-brand">
          <q-img src="~assets/logo.png" class="itta-brand__logo" fit="contain" />
        </div>
        <div class="itta-topnav__actions">
          <q-btn flat round dense icon="favorite_border" aria-label="Wishlist" />
          <q-btn flat round dense icon="notifications_none" aria-label="Alerts" />
          <q-btn
            no-caps
            unelevated
            class="itta-topnav__signin"
            label="Sign in"
            to="/auth/login"
          />
        </div>
      </div>

      <BaseInput
        v-model="search"
        class="itta-topnav__search"
        label="Search designs, fabrics, or a fashioneer"
      >
        <template #append>
          <q-btn dense unelevated class="itta-search-btn bg-primary text-white" icon="search" />
        </template>
      </BaseInput>

      <div class="itta-topnav__chips">
        <q-chip
          v-for="item in quickLinks"
          :key="item"
          clickable
          class="itta-topnav__chip"
          @click="search = item"
        >
          {{ item }}
        </q-chip>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import BaseInput from 'components/base/BaseInput.vue';

const search = ref('');
const quickLinks = [
  'Ankara gowns',
  'Bridal lace',
  'Corporate sets',
  'Kids styles',
  'Aso-ebi fabrics',
];
</script>

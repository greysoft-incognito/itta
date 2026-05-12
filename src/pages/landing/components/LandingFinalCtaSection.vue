<template>
  <section class="itta-section itta-cta">
    <div class="itta-section-kicker">Close the loop</div>
    <div class="text-h4 text-weight-bold">Ready to turn browsing into a live order?</div>
    <div class="text-subtitle2 text-grey-7 q-mt-xs">
      Join as a sewee to request outfits, or as a fashioneer to receive qualified demand and manage jobs with clearer context.
    </div>
    <div class="row q-gutter-sm q-mt-md">
      <BaseButton label="Join as Sewee" type="primary" to="/auth/register" />
      <BaseButton label="Join as Fashioneer" type="ghost" to="/auth/register" />
    </div>
    <div class="itta-cta__stats">
      <div class="itta-cta__stat">
        <div class="itta-cta__stat-value">1 app</div>
        <div class="itta-cta__stat-label">Discover, request, and track</div>
      </div>
      <div class="itta-cta__stat">
        <div class="itta-cta__stat-value">2 roles</div>
        <div class="itta-cta__stat-label">Customers and fashioneers</div>
      </div>
      <div class="itta-cta__stat">
        <div class="itta-cta__stat-value">End-to-end</div>
        <div class="itta-cta__stat-label">From inspiration to delivery</div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import BaseButton from 'components/base/BaseButton.vue';
</script>

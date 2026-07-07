<script setup lang="ts">
// Rental item detail. Nested page (carries a back arrow). Image hero +
// info + booked-window hints. The "Rent now" action now opens the
// multi-step booking flow at /rentals/:id/book — a slide-up modal that
// owns date selection, review, terms acceptance, and confirm.
defineOptions({ name: 'RentalDetailPage' });
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import { rentalsApi } from '@/services/api/rentals';
import { formatNaira } from '@/utils/format';

const route = useRoute();
const router = useRouter();

const { data: item, loading } = useRequest(() => rentalsApi.detail(route.params.id as string), {
  immediate: true,
});

function openBookingFlow() {
  if (!item.value) return;
  void router.push(`/rentals/${item.value.id}/book`);
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-cui-mute">
    <div class="w-7 h-7 rounded-full border-2 border-cui-line border-t-cui-accent animate-spin" />
  </main>

  <NotFoundState
    v-else-if="!item"
    icon="rental"
    title="Rental not found"
    body="This rental item may have been delisted, or the link is stale."
    :primary="{ label: 'Browse rentals', to: '/rentals' }"
  />

  <template v-else>
    <!-- Sticky header. Nested page: keep the back arrow. -->
    <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center">
      <BackButton fallback="/rentals" />
      <h1 class="flex-1 text-center text-base font-bold text-cui-ink truncate px-2">
        {{ item.name }}
      </h1>
      <span class="w-9 h-9" />
    </header>

    <!-- Hero image. -->
    <section class="bg-white px-5 pt-3">
      <div class="aspect-[4/5] rounded-[14px] overflow-hidden bg-cui-panel relative">
        <img
          v-if="item.imageUrl"
          :src="item.imageUrl"
          :alt="item.name"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          class="absolute inset-0 mix-blend-multiply opacity-30"
          :style="{ background: item.swatch }"
        />
      </div>
    </section>

    <!-- Info block: name + seller + pricing + min/max + description. -->
    <section class="bg-white px-5 pt-4 pb-5">
      <h2 class="font-display text-2xl text-cui-ink leading-tight">{{ item.name }}</h2>
      <div class="text-xs text-cui-mute mt-1">
        <span>{{ item.sellerName }}</span>
        <span v-if="item.sellerLocation"> · {{ item.sellerLocation }}</span>
        <span v-if="item.rating">
          · ★ {{ item.rating.toFixed(1) }} ({{ item.reviewCount ?? 0 }})
        </span>
      </div>

      <div class="grid grid-cols-2 gap-3 mt-4 text-xs">
        <div class="bg-cui-panel rounded-card p-3">
          <div class="text-xs font-medium text-cui-mute tracking-wide">PRICE</div>
          <div class="text-base font-bold text-cui-ink mt-0.5 tabular-nums">
            {{ formatNaira(item.pricePerDay) }}<span class="text-xs text-cui-mute"> / day</span>
          </div>
        </div>
        <div class="bg-cui-panel rounded-card p-3">
          <div class="text-xs font-medium text-cui-mute tracking-wide">DEPOSIT</div>
          <div class="text-base font-bold text-cui-ink mt-0.5 tabular-nums">
            {{ formatNaira(item.deposit) }}
          </div>
          <div class="text-xs text-cui-mute leading-4 mt-0.5">Refundable on clean return.</div>
        </div>
        <div class="bg-cui-panel rounded-card p-3">
          <div class="text-xs font-medium text-cui-mute tracking-wide">MIN RENTAL</div>
          <div class="text-base font-bold text-cui-ink mt-0.5">
            {{ item.minDays }} day{{ item.minDays === 1 ? '' : 's' }}
          </div>
        </div>
        <div class="bg-cui-panel rounded-card p-3">
          <div class="text-xs font-medium text-cui-mute tracking-wide">MAX RENTAL</div>
          <div class="text-base font-bold text-cui-ink mt-0.5">
            {{ item.maxDays }} day{{ item.maxDays === 1 ? '' : 's' }}
          </div>
        </div>
      </div>

      <p class="text-sm text-cui-body leading-relaxed mt-5">{{ item.description }}</p>

      <!-- Booked-window hints so the renter can avoid clashes. -->
      <div v-if="item.bookedWindows?.length" class="mt-5">
        <div class="text-xs font-medium text-cui-mute tracking-wide mb-2">ALREADY BOOKED</div>
        <div class="flex flex-wrap gap-1.5">
          <span
            v-for="(w, i) in item.bookedWindows"
            :key="`bw-${i}`"
            class="text-xs font-medium bg-cui-panel text-cui-body px-2.5 py-1 rounded-md"
          >
            {{ w.startDate }} → {{ w.endDate }}
          </span>
        </div>
      </div>
    </section>

    <BottomActionBar label="Rent now" variant="gold" @click="openBookingFlow" />
  </template>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { ordersApi } from '@/services/api/orders';
import { mockReviews } from '@/data/mock';
import { buildFashionId } from '@/utils/fashion-id';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { initialsOf } from '@/utils/format';
import type { Order, Review } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const { track } = useGamificationTracker();

const order = ref<Order | null>(null);
const loading = ref(true);

const rating = ref(0);
const hoverRating = ref(0);
const body = ref('');
const photos = ref<string[]>([]);
const submitting = ref(false);

onMounted(async () => {
  loading.value = true;
  order.value = await ordersApi.detail(route.params.id as string);
  loading.value = false;
});

const canSubmit = computed(() => rating.value > 0 && body.value.trim().length >= 10);

async function submit() {
  if (!canSubmit.value || !order.value || submitting.value) return;
  submitting.value = true;
  // Mock-write to the in-memory store
  const review: Review = {
    id: `rev-${Date.now()}`,
    fashionerId: order.value.fashionerId,
    orderId: order.value.id,
    seweeName: auth.user?.name ?? 'You',
    seweeInitials: initialsOf(auth.user?.name ?? 'You'),
    rating: rating.value,
    body: body.value.trim(),
    garmentTag: order.value.title,
    createdAt: new Date().toISOString(),
  };
  mockReviews.unshift(review);
  // Pretend persistence delay
  await new Promise((r) => setTimeout(r, 350));

  // Sewee credits: review-left, and order-completed if not already counted on
  // this side (idempotency key ensures we don't double-count even if the order
  // detail page later also tries to fire it).
  track('review-left', { forRole: 'sewee', key: `review-${order.value.id}` });
  track('order-completed', {
    forRole: 'sewee',
    key: `order-${order.value.id}`,
  });

  submitting.value = false;
  ui.toast('Review published — thank you!', 'success');
  await router.replace(`/sewee/orders/${order.value.id}`);
}

void buildFashionId; // future use, mock review doesn't need a FashionId yet
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="order">
    <section class="sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
      <BackButton :fallback="`/sewee/orders/${order.id}`" />
      <h1 class="text-base font-bold text-ink-1">Write a review</h1>
      <span class="w-9 h-9" />
    </section>

    <!-- Fashioner row -->
    <section class="px-5 py-4 border-b border-line flex items-center gap-3">
      <AppAvatar :id="order.fashionerId" :name="order.fashionerName" size="md" tone="navy" />
      <div class="min-w-0 flex-1">
        <div class="text-sm font-bold text-ink-1 truncate">{{ order.fashionerName }}</div>
        <div class="text-[11px] text-ink-3">{{ order.title }} · {{ order.fashionId }}</div>
      </div>
    </section>

    <!-- Star picker -->
    <section class="px-5 py-6 text-center">
      <h2 class="text-sm font-bold text-ink-1 mb-3">How was it?</h2>
      <div class="inline-flex items-center gap-1.5" @mouseleave="hoverRating = 0">
        <button
          v-for="n in 5"
          :key="n"
          type="button"
          class="p-1 transition-transform hover:scale-110"
          :aria-label="`${n} star${n === 1 ? '' : 's'}`"
          @click="rating = n"
          @mouseenter="hoverRating = n"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-9 h-9 stroke-gold transition-colors"
            :class="(hoverRating || rating) >= n ? 'fill-gold' : 'fill-none'"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </button>
      </div>
      <p class="text-[11px] text-ink-3 mt-2">
        {{ rating === 0 ? 'Tap a star' : ['', 'Hated it', 'Disappointed', 'Decent', 'Good', 'Loved it'][rating] }}
      </p>
    </section>

    <!-- Body -->
    <section class="px-5 pb-4 grid gap-4">
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Tell other Sewees about it</span>
        <textarea
          v-model="body"
          rows="5"
          placeholder="What was the fit like? How was communication? Would you book again?"
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
        />
        <span class="text-[11px] text-ink-3 mt-1 block">{{ body.length }} chars · min 10</span>
      </label>

      <PhotoUploader
        v-model="photos"
        :max="3"
        label="Photos (optional)"
        hint="Show off the finished piece — boosts trust for future customers."
      />
    </section>

    <!-- Sticky CTA -->
    <div class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent">
      <AppButton variant="gold" :disabled="!canSubmit" :loading="submitting" @click="submit">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2.5" stroke-linecap="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Publish review
      </AppButton>
    </div>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Order not found.</main>
</template>

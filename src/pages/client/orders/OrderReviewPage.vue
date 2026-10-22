<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { invalidateCache } from 'alova';
import { useRequest, useForm } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import FormError from '@/components/ui/FormError.vue';
import { ordersApi } from '@/services/api/orders';
import { buildFashionId } from '@/utils/fashion-id';
import { useUiStore } from '@/stores/ui';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

// Load the order via Alova's useRequest. `data` starts null; on 404 the
// Method throws, leaving `data` null and surfacing on `error` (the template's
// v-else "Order not found." covers the not-found/error case).
const {
  data: order,
  loading,
  error,
} = useRequest(() => ordersApi.detail(route.params.id as string), { immediate: true });

const rating = ref(0);
const hoverRating = ref(0);
const body = ref('');
const photos = ref<string[]>([]);
// Media references from the uploader; we submit ids, the backend attaches them.
const photoRefs = ref<{ id?: string; url: string }[]>([]);

const canSubmit = computed(() => rating.value > 0 && body.value.trim().length >= 10);

// Submit the review through Alova's useForm. The handler reads the rating/body
// refs (and the loaded order's title as the garment tag) and returns the
// `ordersApi.review` Method; `loading` drives the button, `error` surfaces 422
// validation messages, and the success follow-up lives in `onSuccess`.
// `useForm`'s handler signature is `(form, ...sendArgs) => Method`, so we ignore
// `form` and build the payload from the refs directly. Its `loading`/`error` are
// aliased so they don't clash with the detail LOAD hook's above.
const {
  send: submitReview,
  loading: submitting,
  error: submitError,
  onSuccess: onReviewSuccess,
} = useForm(
  () => {
    const o = order.value;
    if (!o) throw new Error('Order not loaded');
    return ordersApi.review(o.id, {
      rating: rating.value,
      body: body.value.trim(),
      garmentTag: o.title,
      photos: photoRefs.value.map((ref) => ref.id).filter((id): id is string => Boolean(id)),
    });
  },
  { immediate: false },
);

onReviewSuccess(() => {
  const orderId = order.value?.id;
  if (!orderId) return;
  // `review-left` (and `order-completed`) are server-awarded authoritative events
  //, the backend grants them on review creation; the client must not POST them.
  // Drop the order-detail cache so it re-fetches with `reviewed: true`.
  void invalidateCache(ordersApi.detail(orderId));

  ui.toast('Review published, thank you!', 'success');
  void router.replace(`/client/orders/${orderId}`);
});

function submit() {
  if (!canSubmit.value || !order.value || submitting.value || !!order.value.reviewed) return;
  void submitReview();
}

void buildFashionId; // future use, review doesn't need a FashionId yet
// `detail()` throws on 404; the template's v-else ("Order not found.") covers
// the resulting null `order`. `error` is exposed for future inline handling.
void error;
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="order">
    <section
      class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line px-5 py-3 flex items-center justify-between"
    >
      <BackButton :fallback="`/client/orders/${order.id}`" />
      <h1 class="text-base font-bold text-cui-ink">Write a review</h1>
      <span class="w-9 h-9" />
    </section>

    <!-- Tailor row -->
    <section class="px-5 py-4 border-b border-cui-line flex items-center gap-3 bg-white">
      <AppAvatar
        :src="order.tailorAvatar ?? undefined"
        :name="order.providerName"
        size="md"
        tone="navy"
      />
      <div class="min-w-0 flex-1">
        <div class="text-sm font-bold text-cui-ink truncate">{{ order.providerName }}</div>
        <div class="text-xs text-cui-mute">{{ order.title }} · {{ order.fashionId }}</div>
      </div>
    </section>

    <!-- Star picker -->
    <section class="px-5 py-6 text-center bg-white">
      <h2 class="text-sm font-bold text-cui-ink mb-3">How was it?</h2>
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
            class="w-9 h-9 stroke-cui-accent transition-colors"
            :class="(hoverRating || rating) >= n ? 'fill-cui-accent' : 'fill-none'"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polygon
              points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
            />
          </svg>
        </button>
      </div>
      <p class="text-xs text-cui-mute mt-2">
        {{
          rating === 0
            ? 'Tap a star'
            : ['', 'Hated it', 'Disappointed', 'Decent', 'Good', 'Loved it'][rating]
        }}
      </p>
    </section>

    <!-- Body -->
    <section class="px-5 pb-4 grid gap-4 bg-white">
      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5"
          >Tell other Clients about it</span
        >
        <textarea
          v-model="body"
          rows="5"
          placeholder="What was the fit like? How was communication? Would you book again?"
          class="w-full bg-white border border-cui-line rounded-btn px-4 py-3 text-sm text-cui-ink placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-2 focus:ring-cui-accent/20"
        />
        <span class="text-xs text-cui-mute mt-1 block">{{ body.length }} chars · min 10</span>
      </label>

      <PhotoUploader
        v-model="photos"
        :max="3"
        kind="milestone"
        label="Photos (optional)"
        hint="Show off the finished piece, boosts trust for future customers."
        @update:refs="(refs) => (photoRefs = refs)"
      />

      <!-- Field/general validation (422) + 403/409 from the review endpoint -->
      <FormError :error="submitError" field="rating" />
      <FormError :error="submitError" field="body" />
      <FormError :error="submitError" />
    </section>

    <BottomActionBar
      label="Publish review"
      variant="gold"
      :disabled="!canSubmit"
      :loading="submitting"
      @click="submit"
    />
  </template>

  <NotFoundState
    v-else
    icon="orders"
    title="Order not found"
    body="We couldn't load this order. It may have been removed or the link is out of date."
    :primary="{ label: 'View my orders', to: '/orders' }"
  />
</template>

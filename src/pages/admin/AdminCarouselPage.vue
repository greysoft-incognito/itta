<script setup lang="ts">
// Home hero carousel management: every slide (incl. hidden / scheduled ones) in
// display order, with reorder, quick active toggle and delete. Adding and
// editing happen on AdminCarouselSlidePage (/admin/carousel/new, /:id).
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import { adminApi, type AdminCarouselSlide } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import AppToggle from '@/components/ui/AppToggle.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';

const router = useRouter();

const {
  data: slides,
  loading,
  send: reload,
} = useRequest(() => adminApi.carousel(), {
  immediate: true,
  initialData: [],
});

// ── Status ──

type SlideStatus = 'active' | 'scheduled' | 'ended' | 'hidden';

const STATUS_STYLES: Record<SlideStatus, string> = {
  active: 'bg-green-100 text-green-700',
  scheduled: 'bg-gold/20 text-navy-1',
  ended: 'bg-line text-ink-3',
  hidden: 'bg-line text-ink-3',
};

function slideStatus(slide: AdminCarouselSlide): SlideStatus {
  const now = Date.now();

  if (!slide.active) {
    return 'hidden';
  }

  if (slide.endsAt && new Date(slide.endsAt).getTime() <= now) {
    return 'ended';
  }

  if (slide.startsAt && new Date(slide.startsAt).getTime() > now) {
    return 'scheduled';
  }

  return 'active';
}

function formatWhen(value: string | null): string {
  if (!value) {
    return '';
  }

  return new Date(value).toLocaleString();
}

// ── Navigation ──

function openCreate(): void {
  void router.push('/admin/carousel/new');
}

function openEdit(slide: AdminCarouselSlide): void {
  void router.push(`/admin/carousel/${slide.id}`);
}

// ── Row actions ──

const { run: reorder, loading: reordering } = useAdminAction(
  (order: string[]) => adminApi.reorderCarousel(order),
  'Order updated',
  reload,
);

function move(index: number, direction: -1 | 1): void {
  const target = index + direction;

  if (target < 0 || target >= slides.value.length) {
    return;
  }

  const order = slides.value.map((slide) => slide.id);
  const [moved] = order.splice(index, 1);
  order.splice(target, 0, moved);

  reorder(order);
}

const { run: setActive } = useAdminAction(
  (id: string, active: boolean) => adminApi.updateCarouselSlide(id, { active }),
  'Slide updated',
  reload,
);

const { run: remove } = useAdminAction(
  (id: string) => adminApi.deleteCarouselSlide(id),
  'Slide removed',
  reload,
);

const pendingDelete = ref<AdminCarouselSlide | null>(null);

const showDeleteConfirm = computed({
  get: () => pendingDelete.value !== null,
  set: (open: boolean) => {
    if (!open) {
      pendingDelete.value = null;
    }
  },
});

function doDelete(): void {
  const slide = pendingDelete.value;
  pendingDelete.value = null;

  if (slide) {
    remove(slide.id);
  }
}
</script>

<template>
  <section class="px-8 py-6 max-w-5xl mx-auto">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="font-display text-2xl font-bold text-navy-1">Home carousel</h1>
        <p class="text-sm text-ink-3 mt-0.5">
          Hero slides on the home screen, shown in this order while active and in schedule.
        </p>
      </div>
      <button
        class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn"
        @click="openCreate"
      >
        + New slide
      </button>
    </div>

    <div v-if="loading && !slides.length" class="text-ink-3 text-sm py-6">Loading…</div>

    <div v-else class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5 w-16">Order</th>
            <th class="text-left px-4 py-2.5">Slide</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="text-left px-4 py-2.5">Active</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="(slide, index) in slides" :key="slide.id" class="hover:bg-warm/40">
            <td class="px-4 py-3">
              <div class="flex flex-col items-start gap-1">
                <button
                  class="w-7 h-6 grid place-items-center rounded border border-line bg-white hover:bg-warm disabled:opacity-30"
                  aria-label="Move up"
                  :disabled="index === 0 || reordering"
                  @click="move(index, -1)"
                >
                  <i class="ri-arrow-up-s-line" />
                </button>
                <button
                  class="w-7 h-6 grid place-items-center rounded border border-line bg-white hover:bg-warm disabled:opacity-30"
                  aria-label="Move down"
                  :disabled="index === slides.length - 1 || reordering"
                  @click="move(index, 1)"
                >
                  <i class="ri-arrow-down-s-line" />
                </button>
              </div>
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-3">
                <img
                  :src="slide.imageUrl ?? undefined"
                  alt=""
                  class="w-32 h-14 object-cover rounded-md border border-line bg-warm shrink-0"
                />
                <div class="min-w-0">
                  <div class="font-semibold text-ink-1 truncate">
                    {{ slide.title || 'Untitled slide' }}
                  </div>
                  <div v-if="slide.subtitle" class="text-xs text-ink-3 truncate max-w-xs">
                    {{ slide.subtitle }}
                  </div>
                  <span
                    v-if="slide.tagLabel"
                    class="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-warm text-ink-2"
                  >
                    {{ slide.tagLabel }}
                  </span>
                </div>
              </div>
            </td>
            <td class="px-4 py-3">
              <span
                :class="[
                  'text-[11px] font-bold px-2 py-0.5 rounded-md capitalize',
                  STATUS_STYLES[slideStatus(slide)],
                ]"
              >
                {{ slideStatus(slide) }}
              </span>
              <div v-if="slide.startsAt || slide.endsAt" class="text-[11px] text-ink-3 mt-1">
                <div v-if="slide.startsAt">From {{ formatWhen(slide.startsAt) }}</div>
                <div v-if="slide.endsAt">Until {{ formatWhen(slide.endsAt) }}</div>
              </div>
            </td>
            <td class="px-4 py-3">
              <AppToggle
                :model-value="slide.active"
                @update:model-value="(value: boolean) => setActive(slide.id, value)"
              />
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap">
              <button
                class="w-8 h-8 inline-grid place-items-center rounded-lg border border-line bg-white hover:bg-warm text-navy-1"
                aria-label="Edit"
                title="Edit"
                @click="openEdit(slide)"
              >
                <i class="ri-pencil-line" />
              </button>
              <button
                class="w-8 h-8 ml-1 inline-grid place-items-center rounded-lg border border-line bg-white hover:bg-coral-light text-coral"
                aria-label="Delete"
                title="Delete"
                @click="pendingDelete = slide"
              >
                <i class="ri-delete-bin-line" />
              </button>
            </td>
          </tr>
          <tr v-if="!slides.length">
            <td colspan="5" class="px-4 py-6 text-center text-ink-3">
              No slides yet. Add one to fill the home carousel.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ConfirmSheet
      v-model="showDeleteConfirm"
      title="Delete this slide?"
      :body="`${pendingDelete?.title || 'This slide'} will be removed from the home carousel. This cannot be undone.`"
      confirm-label="Delete slide"
      variant="danger"
      @confirm="doDelete"
      @cancel="pendingDelete = null"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { designsApi } from '@/services/api/designs';
import { fashionersApi } from '@/services/api/fashioners';
import { useWishlistStore } from '@/stores/wishlist';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { designImage } from '@/utils/images';
import type { Design, Fashioner } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const wishlist = useWishlistStore();
const ui = useUiStore();

const design = ref<Design | null>(null);
const fashioner = ref<Fashioner | null>(null);
const loading = ref(true);

const bookmarked = computed(() => (design.value ? wishlist.hasDesign(design.value.id) : false));
function toggleBookmark() {
  if (!design.value) return;
  const wasSaved = wishlist.hasDesign(design.value.id);
  wishlist.toggleDesign(design.value.id);
  ui.toast(wasSaved ? 'Removed from wishlist' : 'Saved to wishlist', 'success');
}

onMounted(async () => {
  loading.value = true;
  design.value = await designsApi.detail(route.params.id as string);
  if (design.value) {
    fashioner.value = await fashionersApi.detail(design.value.fashionerId);
  }
  loading.value = false;
});

const isPremium = computed(() => !!design.value?.isPremium);

function copyId() {
  if (!design.value) return;
  void navigator.clipboard?.writeText(design.value.fashionId);
}
function requestThis() {
  if (!design.value) return;
  void router.push({
    path: '/sewee/sew-request',
    query: { fashioner: design.value.fashionerId, design: design.value.id },
  });
}
function viewFashioner() {
  if (!fashioner.value) return;
  void router.push(`/fashioners/${fashioner.value.id}`);
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="design">
    <!-- Hero image -->
    <section class="relative h-[60vh] min-h-[420px] overflow-hidden bg-warm">
      <img
        :src="designImage(design.id)"
        :alt="design.title"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div class="absolute inset-0 mix-blend-multiply opacity-55" :style="{ background: design.swatch }" />
      <div class="absolute inset-x-0 top-0 z-10 px-5 pt-3.5 flex items-center justify-between">
        <BackButton tone="dark" />
        <button
          class="w-9 h-9 rounded-full bg-white/15 backdrop-blur grid place-items-center"
          :aria-label="bookmarked ? 'Remove from wishlist' : 'Save to wishlist'"
          @click="toggleBookmark"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-white"
            :class="bookmarked ? 'fill-coral stroke-coral' : 'fill-none'"
            stroke-width="2"
          >
            <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
          </svg>
        </button>
      </div>

      <!-- Premium overlay -->
      <div
        v-if="isPremium"
        class="absolute inset-x-0 bottom-0 z-10 pt-10 pb-6 px-5 text-white"
        style="background: linear-gradient(transparent, rgba(13,27,42,0.95))"
      >
        <div class="inline-flex items-center gap-1.5 bg-navy-1/70 px-2.5 py-1 rounded-md text-[9px] font-extrabold tracking-wider text-gold mb-2.5">
          <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold fill-none" stroke-width="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
          ITTA PLUS PREMIUM
        </div>
        <h1 class="font-display text-2xl font-extrabold leading-tight">{{ design.title }}</h1>
        <p class="text-sm text-white/70 mt-1">Subscribe to Itta Plus to unlock pricing and full design</p>
      </div>
      <div
        v-else
        class="absolute inset-x-0 bottom-0 z-10 pt-10 pb-6 px-5 text-white"
        style="background: linear-gradient(transparent, rgba(13,27,42,0.85))"
      >
        <h1 class="font-display text-3xl font-extrabold leading-tight">{{ design.title }}</h1>
        <div class="flex items-center gap-2 mt-2">
          <span class="text-2xl font-extrabold font-display text-gold">{{ formatNaira(design.price) }}</span>
          <span class="text-xs text-white/60">starting price</span>
        </div>
      </div>
    </section>

    <!-- Fashion ID strip -->
    <section class="px-5 py-4 flex items-center justify-between border-b border-line">
      <div>
        <div class="text-[10px] font-bold text-ink-3 tracking-wider">FASHION ID</div>
        <div class="text-sm font-extrabold text-navy-1 mt-0.5">{{ design.fashionId }}</div>
      </div>
      <button
        type="button"
        class="text-xs font-bold text-navy-4 hover:text-navy-1 flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-warm transition-colors"
        @click="copyId"
      >
        <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 stroke-navy-4 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
        Copy
      </button>
    </section>

    <!-- Fashioner mini card -->
    <section v-if="fashioner" class="px-5 py-4 border-b border-line">
      <button type="button" class="flex items-center gap-3 w-full text-left" @click="viewFashioner">
        <AppAvatar :name="fashioner.name" size="md" tone="navy" />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-ink-1 truncate">{{ fashioner.name }}</span>
            <span
              v-if="fashioner.proSubscriber"
              class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider"
            >
              PRO
            </span>
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            ★ {{ fashioner.rating.toFixed(1) }} ({{ fashioner.reviewCount }}) · {{ fashioner.location }}
          </div>
        </div>
        <span class="text-lg text-ink-3">›</span>
      </button>
    </section>

    <!-- Description -->
    <section class="px-5 py-5">
      <h2 class="text-xs font-bold text-ink-3 tracking-wider mb-2">ABOUT THIS DESIGN</h2>
      <p class="text-sm text-ink-2 leading-relaxed">
        Curated piece from <strong class="text-ink-1">{{ fashioner?.name }}</strong>. The design is fully bespoke —
        you'll be measured, fabric selected, and the cut adjusted to your body. Use this as a starting point or send
        the Fashion ID directly to any fashioner.
      </p>
    </section>

    <!-- Sticky CTA -->
    <div class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent">
      <AppButton v-if="!isPremium" variant="primary" @click="requestThis">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-white fill-none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
        Request this design
      </AppButton>
      <AppButton v-else variant="gold">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2.5" stroke-linecap="round">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
        Unlock with Itta Plus
      </AppButton>
    </div>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Design not found.</main>
</template>

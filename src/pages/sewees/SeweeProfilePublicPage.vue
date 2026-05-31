<script setup lang="ts">
// Public Sewee profile — viewable by anyone authenticated. Surfaces avatar, follow count,
// follow button, location, fashion ID, and the Sewee's public posts (read-only entry).
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import { findSewee } from '@/data/mock';
import { sewPostsApi } from '@/services/api/sew-posts';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useWishlistStore } from '@/stores/wishlist';
import { useRouter } from 'vue-router';
import type { Sewee, SewPost } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const wishlist = useWishlistStore();

const sewee = ref<Sewee | null>(null);
const posts = ref<SewPost[]>([]);
const loading = ref(true);

onMounted(async () => {
  loading.value = true;
  const id = route.params.id as string;
  sewee.value = findSewee(id) ?? null;
  if (sewee.value) {
    posts.value = await sewPostsApi.listBySewee(sewee.value.id);
  }
  loading.value = false;
});

const isSelf = computed(() => sewee.value?.id === auth.user?.id);
const isFollowing = computed(() => (sewee.value ? wishlist.hasSewee(sewee.value.id) : false));
const followerCount = computed(() => sewee.value?.followerCount ?? 0);

function toggleFollow() {
  if (!sewee.value) return;
  const was = isFollowing.value;
  wishlist.toggleSewee(sewee.value.id);
  ui.toast(was ? `Unfollowed ${sewee.value.name}` : `Following ${sewee.value.name}`, 'success');
}
function openPost(id: string) {
  void router.push(`/sewee/posts/${id}`);
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="sewee">
    <!-- Hero -->
    <section
      class="relative px-5 pt-12 pb-6 overflow-hidden text-white"
      style="background: linear-gradient(160deg, #0d1b2a, #1b2d45 55%, #2e4057)"
    >
      <HeroDecor />
      <div class="relative z-10 flex items-center justify-between">
        <BackButton fallback="/sewee" tone="dark" />
        <span class="text-base font-bold">Profile</span>
        <span class="w-9 h-9" />
      </div>

      <div class="relative z-10 mt-6 flex items-center gap-4">
        <AppAvatar :name="sewee.name" size="xl" tone="gold" shape="square" />
        <div class="min-w-0 flex-1">
          <h1 class="font-display text-2xl font-extrabold truncate">{{ sewee.name }}</h1>
          <div class="text-[11px] text-white/55 mt-0.5 flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold fill-none" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {{ sewee.location ?? 'Nigeria' }}
          </div>
          <div class="text-[10px] text-gold/80 font-bold tracking-wider mt-1">
            {{ sewee.fashionId }}
          </div>
        </div>
      </div>

      <!-- Stats row -->
      <div class="relative z-10 mt-5 grid grid-cols-3 bg-white/[0.06] border border-white/10 rounded-xl p-3.5">
        <div class="text-center">
          <div class="text-lg font-extrabold font-display">{{ followerCount }}</div>
          <div class="text-[9px] text-white/50 font-semibold tracking-wider">FOLLOWERS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-lg font-extrabold font-display">{{ posts.length }}</div>
          <div class="text-[9px] text-white/50 font-semibold tracking-wider">POSTS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-lg font-extrabold font-display">{{ isSelf ? wishlist.followingCount : '—' }}</div>
          <div class="text-[9px] text-white/50 font-semibold tracking-wider">FOLLOWING</div>
        </div>
      </div>

      <!-- Follow CTA -->
      <div v-if="!isSelf" class="relative z-10 mt-4">
        <button
          type="button"
          :class="[
            'w-full py-3 rounded-btn text-sm font-extrabold transition-colors tap-press',
            isFollowing
              ? 'bg-white text-navy-1 border-[1.5px] border-white'
              : 'bg-gold text-navy-1 hover:brightness-105',
          ]"
          @click="toggleFollow"
        >
          {{ isFollowing ? 'Following ✓' : 'Follow' }}
        </button>
      </div>
      <div v-else class="relative z-10 mt-4 text-center text-[11px] text-white/55">
        This is your public profile.
      </div>
    </section>

    <!-- Public posts -->
    <section class="px-5 py-5">
      <h2 class="text-sm font-bold text-ink-1 mb-3">Public posts</h2>
      <div v-if="posts.length" class="grid gap-2.5">
        <SewPostCard v-for="p in posts" :key="p.id" :post="p" variant="full" @click="openPost(p.id)" />
      </div>
      <AppEmptyState
        v-else
        icon="posts"
        title="No public posts yet"
        :body="`${sewee.name.split(' ')[0]} hasn't shared a sew post yet.`"
      />
    </section>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Sewee not found.</main>
</template>

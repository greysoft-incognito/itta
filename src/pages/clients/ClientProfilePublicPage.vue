<script setup lang="ts">
// Public Client profile, viewable by anyone authenticated. Surfaces avatar, follow count,
// follow button, location, fashion ID, and the Client's public posts (read-only entry).
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import { clientsApi } from '@/services/api/clients';
import { sewPostsApi } from '@/services/api/sew-posts';
import { useRequest } from '@/services/alova';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useWishlistStore } from '@/stores/wishlist';
import { useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const wishlist = useWishlistStore();

// Client identity now resolves from the real API (GET /clients/:id). `client`
// starts undefined and the template guards with v-if/v-else.
const { data: client, loading: clientLoading } = useRequest(
  () => clientsApi.detail(route.params.id as string),
  { immediate: true },
);

// Posts depend on the route id (listByClient takes the client id), so key the
// fetch off the route param directly rather than the loaded client object.
const { data: res } = useRequest(
  () => sewPostsApi.listByClient(route.params.id as string, { perPage: 24 }),
  { immediate: true },
);
const posts = computed(() => res.value?.data ?? []);

const isSelf = computed(() => client.value?.id === auth.user?.id);
const isFollowing = computed(() => (client.value ? wishlist.hasClient(client.value.id) : false));
const followerCount = computed(() => client.value?.followerCount ?? 0);

function toggleFollow() {
  if (!client.value) return;
  const was = isFollowing.value;
  wishlist.toggleClient(client.value.id);
  ui.toast(was ? `Unfollowed ${client.value.name}` : `Following ${client.value.name}`, 'success');
}

// /client/** is role-gated; send each role to its own post-detail surface so
// non-client viewers (tailors browsing a requester's profile) don't bounce
// off the router guard.
function openPost(id: string) {
  void router.push(auth.role === 'tailor' ? `/tailor/sew-posts/${id}` : `/client/posts/${id}`);
}

// Same guard problem for the back fallback — land on the viewer's own home.
const backFallback = computed(() => auth.dashboardPath());
</script>

<template>
  <DetailPageSkeleton v-if="clientLoading" />

  <template v-else-if="client">
    <HeroShell
      title="Profile"
      :back-fallback="backFallback"
      gradient="linear-gradient(160deg, #0f172a 30%, #3730a3 160%)"
    >
      <div class="flex items-center gap-4">
        <AppAvatar
          :src="client.avatarUrl"
          :name="client.name"
          size="xl"
          tone="gold"
          shape="square"
        />
        <div class="min-w-0 flex-1">
          <h1 class="font-display text-2xl font-bold truncate">{{ client.name }}</h1>
          <div class="text-xs text-white/55 mt-0.5 flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-white/70 fill-none" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {{ client.location ?? 'Nigeria' }}
          </div>
          <div class="text-xs text-white/80 font-medium tracking-[0.22em] mt-1">
            {{ client.fashionId }}
          </div>
        </div>
      </div>

      <!-- Stats row -->
      <div class="mt-5 grid grid-cols-3 bg-white/[0.06] border border-white/10 rounded-xl p-3.5">
        <div class="text-center">
          <div class="text-lg font-bold font-display">{{ followerCount }}</div>
          <div class="text-[10px] leading-4 text-white/50 font-medium tracking-wide">FOLLOWERS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-lg font-bold font-display">{{ posts.length }}</div>
          <div class="text-[10px] leading-4 text-white/50 font-medium tracking-wide">POSTS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-lg font-bold font-display">
            {{ isSelf ? wishlist.followingCount : '—' }}
          </div>
          <div class="text-[10px] leading-4 text-white/50 font-medium tracking-wide">FOLLOWING</div>
        </div>
      </div>

      <!-- Follow CTA -->
      <div v-if="!isSelf" class="mt-4">
        <button
          type="button"
          :class="[
            'w-full py-3 rounded-btn text-sm font-bold transition-colors tap-press inline-flex items-center justify-center gap-1.5',
            isFollowing
              ? 'bg-white/15 text-white border-[1.5px] border-white/70'
              : 'bg-white text-cui-ink hover:bg-white/90',
          ]"
          @click="toggleFollow"
        >
          <svg
            v-if="isFollowing"
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {{ isFollowing ? 'Following' : 'Follow' }}
        </button>
      </div>
      <div v-else class="mt-4 text-center text-xs text-white/55">
        This is your public profile.
      </div>
    </HeroShell>

    <!-- Public posts -->
    <section class="px-5 py-5 bg-white">
      <h2 class="text-sm font-bold text-cui-ink mb-3">Public posts</h2>
      <div v-if="posts.length" class="grid gap-2.5">
        <SewPostCard
          v-for="p in posts"
          :key="p.id"
          :post="p"
          variant="full"
          @click="openPost(p.id)"
        />
      </div>
      <AppEmptyState
        v-else
        icon="posts"
        title="No public posts yet"
        :body="`${client.name.split(' ')[0]} hasn't shared a sew request yet.`"
      />
    </section>
  </template>

  <NotFoundState
    v-else
    icon="tailor"
    title="Profile not found"
    body="This client profile may have been removed."
  />
</template>

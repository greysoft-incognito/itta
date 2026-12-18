<script setup lang="ts">
// Full-screen follows drawer, Following | Followers tabs. Mirrors the
// NotificationsDrawer behaviour wholesale: slides in from the right over
// everything (fixed inset-0, z-[90]), freezes the page behind it via the
// shared body scroll lock, and its list scrolls internally.
//
// Data: `GET /me/following` returns id lists ({ tailors[], clients[] })
// which are hydrated in parallel through the existing detail endpoints.
// A followers LIST endpoint doesn't exist yet (only `followerCount` on
// the user), that tab shows the count with an honest placeholder until
// the backend ships it (see BACKEND_TODO §8.o).
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { followsApi } from '@/services/api/follows';
import { tailorsApi } from '@/services/api/tailors';
import { clientsApi } from '@/services/api/clients';
import { useBodyScrollLock } from '@/composables/useBodyScrollLock';
import { useWishlistStore } from '@/stores/wishlist';
import { useBackDismiss } from '@/composables/useBackDismiss';

export type FollowsTab = 'following' | 'followers';

interface FollowRow {
  kind: 'tailor' | 'client';
  id: string;
  name: string;
  avatarUrl?: string;
  sub: string;
}

interface Props {
  modelValue: boolean;
  /** Which tab to land on when opened. */
  tab?: FollowsTab;
  followerCount?: number;
}
const props = withDefaults(defineProps<Props>(), { tab: 'following', followerCount: 0 });
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>();

const router = useRouter();
const wishlist = useWishlistStore();

const open = computed(() => props.modelValue);
useBodyScrollLock(open);

const activeTab = ref<FollowsTab>(props.tab);
watch(
  () => [props.modelValue, props.tab] as const,
  ([isOpen, tab]) => {
    if (isOpen) activeTab.value = tab;
  },
);

function close() {
  emit('update:modelValue', false);
}

useBackDismiss(() => props.modelValue, close);

// ── Following list (ids → hydrated rows) ────────────────────────────────
const loading = ref(false);
const rows = ref<FollowRow[]>([]);
const loadedOnce = ref(false);

async function loadFollowing() {
  loading.value = true;
  try {
    const ids = await followsApi.following();
    const [tailors, clients] = await Promise.all([
      Promise.allSettled((ids.tailors ?? []).map((id) => tailorsApi.detail(id))),
      Promise.allSettled((ids.clients ?? []).map((id) => clientsApi.detail(id))),
    ]);
    const next: FollowRow[] = [];
    for (const r of tailors) {
      if (r.status !== 'fulfilled' || !r.value) continue;
      next.push({
        kind: 'tailor',
        id: r.value.id,
        name: r.value.name,
        avatarUrl: r.value.avatarUrl ?? undefined,
        sub: `Tailor${r.value.location ? ` · ${r.value.location}` : ''}`,
      });
    }
    for (const r of clients) {
      if (r.status !== 'fulfilled' || !r.value) continue;
      next.push({
        kind: 'client',
        id: r.value.id,
        name: r.value.name,
        avatarUrl: r.value.avatarUrl ?? undefined,
        sub: `Client${r.value.location ? ` · ${r.value.location}` : ''}`,
      });
    }
    rows.value = next;
    loadedOnce.value = true;
  } finally {
    loading.value = false;
  }
}

// (Re)load every open so unfollows made elsewhere are reflected.
watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) void loadFollowing();
  },
);

function openRow(row: FollowRow) {
  close();
  void router.push(row.kind === 'tailor' ? `/tailors/${row.id}` : `/clients/${row.id}`);
}

// Unfollow straight from the list, optimistic (store fires the API) with
// the row dropped locally so the list answers immediately.
function unfollow(row: FollowRow) {
  if (row.kind === 'tailor') wishlist.toggleTailor(row.id);
  else wishlist.toggleClient(row.id);
  rows.value = rows.value.filter((r) => !(r.kind === row.kind && r.id === row.id));
}

const tabs = computed(() => [
  { key: 'following', label: 'Following', badge: rows.value.length || null },
  { key: 'followers', label: 'Followers', badge: props.followerCount || null },
]);
</script>

<template>
  <Transition name="follows-drawer">
    <aside
      v-if="modelValue"
      class="fixed inset-0 z-[90] bg-white flex flex-col"
      role="dialog"
      aria-label="Following and followers"
    >
      <!-- Header, back chevron + title, same chrome as the app's drawers. -->
      <header
        class="px-4 pb-2.5 flex items-center gap-2 shrink-0 bg-white"
        style="padding-top: max(0.75rem, env(safe-area-inset-top))"
      >
        <button
          type="button"
          class="w-9 h-9 grid place-items-center text-cui-ink hover:text-cui-body transition-colors"
          aria-label="Close"
          @click="close"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 fill-none stroke-current"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 class="text-base font-bold text-cui-ink">Your network</h1>
      </header>

      <AppTabs
        :model-value="activeTab"
        :tabs="tabs"
        @update:model-value="(v: string) => (activeTab = v as FollowsTab)"
      />

      <!-- Body, internal scroll only; the page behind is frozen. -->
      <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <!-- ── Following ── -->
        <template v-if="activeTab === 'following'">
          <div v-if="loading && !loadedOnce" class="px-5 py-4 grid gap-4">
            <div v-for="i in 4" :key="`fl-sk-${i}`" class="flex items-center gap-3">
              <AppSkeleton w="w-10" h="h-10" rounded="full" />
              <div class="flex-1">
                <AppSkeleton w="w-1/2" h="h-3.5" />
                <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1.5" />
              </div>
            </div>
          </div>
          <AppEmptyState
            v-else-if="!rows.length"
            icon="generic"
            title="Not following anyone yet"
            body="Follow tailors you like and they'll show up here, their new designs feed your recommendations."
          />
          <ul v-else class="fade-divide-y">
            <li v-for="row in rows" :key="`${row.kind}-${row.id}`">
              <div
                class="px-5 py-3 flex items-center gap-3 hover:bg-cui-panel transition-colors cursor-pointer"
                role="button"
                tabindex="0"
                @click="openRow(row)"
                @keydown.enter="openRow(row)"
              >
                <AppAvatar :src="row.avatarUrl" :name="row.name" size="md" />
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-bold text-cui-ink truncate">{{ row.name }}</div>
                  <div class="text-xs text-cui-mute mt-0.5 truncate">{{ row.sub }}</div>
                </div>
                <button
                  type="button"
                  class="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border border-cui-line text-cui-body hover:border-cui-err/50 hover:text-cui-err transition-colors"
                  @click.stop="unfollow(row)"
                >
                  Unfollow
                </button>
              </div>
            </li>
          </ul>
        </template>

        <!-- ── Followers ── -->
        <template v-else>
          <AppEmptyState
            icon="generic"
            :title="
              followerCount > 0
                ? `${followerCount} ${followerCount === 1 ? 'person follows' : 'people follow'} you`
                : 'No followers yet'
            "
            :body="
              followerCount > 0
                ? 'The full follower list is on its way, the backend endpoint for it is being built.'
                : 'Post sew requests and complete orders, clients and tailors who like your style will follow you.'
            "
          />
        </template>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
/* Same slide as the notifications drawer. */
.follows-drawer-enter-active,
.follows-drawer-leave-active {
  transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.follows-drawer-enter-from,
.follows-drawer-leave-to {
  transform: translateX(100%);
}
</style>

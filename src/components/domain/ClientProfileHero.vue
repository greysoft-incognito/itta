<script setup lang="ts">
// Client profile header — flat, white-surface. Replaces the previous
// navy-gradient hero (HeroShell). The username + avatar now share
// the sticky header row with the notifications bell + settings
// gear, so we don't leave the empty top band that opened up once
// the back button was dropped from parent pages.
//
// Doodles (HeroDecor) are kept for now to see how they read on
// the white surface — easy to drop if they feel out of place.
import { RouterLink } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import FashionIdChip from '@/components/ui/FashionIdChip.vue';
import VerifiedBadge from '@/components/domain/VerifiedBadge.vue';
import AccountSwitcher from '@/components/domain/AccountSwitcher.vue';
import TierBadge from '@/components/gamification/TierBadge.vue';
import NotificationsBell from '@/components/layout/NotificationsBell.vue';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import type { AccountKyc, Client, TierDef } from '@/types/domain';

interface Props {
  user: Client | null;
  kyc: AccountKyc | null;
  tierDef: TierDef | null;
  followerCount?: number;
  followingCount?: number;
  postCount?: number;
}
withDefaults(defineProps<Props>(), {
  followerCount: 0,
  followingCount: 0,
  postCount: 0,
});
const emit = defineEmits<{
  /** Stats-strip taps: open the follows drawer on a tab / go to posts. */
  followers: [];
  following: [];
  posts: [];
}>();
</script>

<template>
  <!-- Sticky white header. Avatar + name on the left share the row
       with the bell + settings on the right — no more empty band
       above the username. Avatar dropped from `lg` (64px) to `sm`
       (36px) and uses AppAvatar's default circle shape so it lines
       up cleanly with the 36px action icons. -->
  <header
    class="sticky top-0 z-40 bg-white px-5 pb-3 flex items-center justify-between gap-3"
    style="padding-top: max(0.875rem, env(safe-area-inset-top))"
  >
    <div v-if="user" class="flex items-center gap-2.5 min-w-0 flex-1">
      <AppAvatar
        :src="user.avatarUrl"
        :name="user.name"
        size="sm"
        tone="gold"
      />
      <div class="min-w-0 flex-1 flex items-center gap-1.5">
        <span class="text-[15px] font-bold text-cui-ink truncate">
          {{ user.name }}
        </span>
        <VerifiedBadge :kyc="kyc" :size="14" />
        <AccountSwitcher tone="dark" :size="14" />
      </div>
    </div>
    <div class="flex items-center gap-2 shrink-0">
      <NotificationsBell tone="light" :size="22" />
      <RouterLink
        to="/settings"
        class="w-9 h-9 grid place-items-center text-cui-ink hover:text-cui-accent transition-colors"
        aria-label="Settings"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 fill-none stroke-current"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
          />
        </svg>
      </RouterLink>
    </div>
  </header>

  <!-- Hero body. No gradient — just a white surface with the doodles
       lightly overlaid. `mixed` tone renders the motifs in soft indigo
       (the `gold` tone now paints white line-art for dark heroes,
       which would be invisible on this white surface). Holds the
       Fashion ID + tier badge row and the stats strip. -->
  <section class="relative overflow-hidden bg-white px-5 pt-1 pb-5">
    <HeroDecor tone="mixed" />
    <div class="relative z-10 grid gap-4">
      <div class="flex items-center justify-between gap-3">
        <!-- Meta row: location + fashion ID stacked, tier badge on
             the right. Location moved here from beside the name so
             the header row stays a single visual unit. -->
        <div class="min-w-0 flex flex-col gap-1">
          <div class="text-xs text-cui-mute flex items-center gap-1 min-w-0">
            <svg
              viewBox="0 0 24 24"
              class="w-3 h-3 stroke-cui-mute fill-none shrink-0"
              stroke-width="2"
              aria-hidden="true"
            >
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span class="truncate">{{ user?.location ?? 'Nigeria' }}</span>
          </div>
          <FashionIdChip
            v-if="user?.fashionId"
            :id="user.fashionId"
            tone="accent"
            class="text-xs font-medium"
          />
        </div>
        <TierBadge v-if="tierDef" :tier="tierDef" size="sm" />
      </div>

      <!-- Stats strip. Soft panel card; every cell is a real tap target —
           followers/following open the follows drawer, posts goes to the
           user's requests. -->
      <div class="grid grid-cols-3 bg-cui-panel border border-cui-line rounded-xl p-1">
        <button
          type="button"
          class="text-center py-2 rounded-lg hover:bg-cui-line/40 transition-colors tap-press"
          @click="emit('followers')"
        >
          <div class="text-base font-bold text-cui-ink font-display">{{ followerCount }}</div>
          <div class="text-[10px] leading-4 text-cui-mute font-medium tracking-wide">FOLLOWERS</div>
        </button>
        <button
          type="button"
          class="text-center py-2 rounded-lg border-l border-cui-line hover:bg-cui-line/40 transition-colors tap-press"
          @click="emit('following')"
        >
          <div class="text-base font-bold text-cui-ink font-display">{{ followingCount }}</div>
          <div class="text-[10px] leading-4 text-cui-mute font-medium tracking-wide">FOLLOWING</div>
        </button>
        <button
          type="button"
          class="text-center py-2 rounded-lg border-l border-cui-line hover:bg-cui-line/40 transition-colors tap-press"
          @click="emit('posts')"
        >
          <div class="text-base font-bold text-cui-ink font-display">{{ postCount }}</div>
          <div class="text-[10px] leading-4 text-cui-mute font-medium tracking-wide">POSTS</div>
        </button>
      </div>
    </div>
  </section>
</template>

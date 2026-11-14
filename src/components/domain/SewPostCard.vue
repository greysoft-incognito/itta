<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import DemoVisualPlaceholder from '@/components/domain/DemoVisualPlaceholder.vue';
import { formatBudgetRange, formatTimeAgo } from '@/utils/format';
import { buildDemoVisuals, parseDemoCount, stripDemoTags } from '@/utils/demo-visuals';
import type { SewPost } from '@/types/domain';

interface Props {
  post: SewPost;
  variant?: 'full' | 'peek' | 'flat' | 'quote';
}
const props = withDefaults(defineProps<Props>(), { variant: 'full' });

// `budget` can be missing on a card whose post is mid-swap (a cached list
// re-rendering while the route changes). One throw here blanks the whole
// incoming page, so a missing budget reads as an open bid instead.
const isOpen = computed(() => !props.post.budget || props.post.budget.kind === 'open');
// Demo-visual count rides on the post's own tags (`__demo:N`), so every
// device sees the same placeholders. `displayTags` is the tag list with
// that marker stripped, used wherever tags surface in the card.
const displayTags = computed(() => stripDemoTags(props.post.tags));
const budgetText = computed(() =>
  isOpen.value
    ? 'OPEN BID'
    : formatBudgetRange(
        props.post.budget?.amount,
        props.post.budget?.amount && props.post.budget.amount + 20000,
      ),
);
// Visuals = server-resolved tiles ∪ demo placeholders derived from the
// `__demo:N` tag on the post. Drop the merge once real uploads are wired.
const visuals = computed(() => [
  ...(props.post.visuals ?? []),
  ...buildDemoVisuals(parseDemoCount(props.post.tags)),
]);
const visibleVisuals = computed(() => visuals.value.slice(0, 3));
const extraCount = computed(() => Math.max(0, visuals.value.length - visibleVisuals.value.length));

// Char-clamp for the quote variant. CSS line-clamp can't be used because the
// quote layout floats the avatar so body text wraps around + under it, and
// line-clamp creates a block formatting context that breaks float-wrap.
// ~220 chars ≈ 3 lines in the typical homepage card width.
const QUOTE_BODY_MAX = 220;
const quoteBody = computed(() => {
  const body = props.post.body;
  if (body.length <= QUOTE_BODY_MAX) return body;
  const cut = body.slice(0, QUOTE_BODY_MAX);
  const lastSpace = cut.lastIndexOf(' ');
  const trimmed = lastSpace > 0 ? cut.slice(0, lastSpace) : cut;
  return trimmed.replace(/[\s,.;:!?…]+$/, '') + '…';
});
</script>

<template>
  <!-- FLAT, edge-to-edge twitter-style row. Whole card is the affordance,
       no "View post" button, bid count sits inline with the meta row.
       The bottom hairline is intentionally half-opacity so it reads as a
       quiet divider, not a hard line. -->
  <article
    v-if="variant === 'flat'"
    class="bg-white px-5 py-3.5 border-b border-cui-line cursor-pointer hover:bg-cui-panel transition-colors"
  >
    <header class="flex items-center gap-2.5 mb-2">
      <RouterLink
        :to="`/clients/${post.clientId}`"
        class="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-90"
        @click.stop
      >
        <AppAvatar :src="post.clientAvatarUrl" :name="post.clientName" size="sm" tone="warm" />
        <div class="min-w-0">
          <div class="text-xs font-bold text-cui-ink truncate">{{ post.clientName }}</div>
          <div class="text-xs text-cui-mute flex items-center gap-1.5">
            <span>{{ formatTimeAgo(post.createdAt) }}</span>
            <span class="text-cui-mute/40">·</span>
            <span>{{ post.bidCount }} bid{{ post.bidCount === 1 ? '' : 's' }}</span>
          </div>
        </div>
      </RouterLink>
      <span
        :class="[
          'text-xs font-medium px-2.5 py-1 rounded-lg tracking-wide',
          isOpen ? 'bg-cui-accent/10 text-cui-accent-deep' : 'bg-cui-panel text-cui-body',
        ]"
      >
        {{ budgetText }}
      </span>
    </header>
    <p class="text-sm text-cui-body leading-relaxed mb-2.5">{{ post.body }}</p>
    <div v-if="visibleVisuals.length" class="grid grid-cols-3 gap-1.5">
      <div
        v-for="(v, i) in visibleVisuals"
        :key="`${v.kind}-${i}`"
        class="relative aspect-square rounded-[14px] overflow-hidden bg-cui-panel"
      >
        <DemoVisualPlaceholder v-if="v.isDemo" />
        <img
          v-else-if="v.src"
          :src="v.src"
          :alt="v.label ?? ''"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-if="!v.isDemo"
          class="absolute inset-0 mix-blend-multiply opacity-40"
          :style="{ background: v.swatch }"
        />
        <span
          v-if="i === visibleVisuals.length - 1 && extraCount > 0"
          class="absolute inset-0 bg-cui-ink/30 backdrop-blur-md text-white font-bold grid place-items-center text-sm"
        >
          +{{ extraCount }}
        </span>
      </div>
    </div>
  </article>

  <!-- QUOTE variant. Floated avatar, header (name · date · bids) sits on
       its right, body text starts on the next line still to the right of
       the avatar, and wraps under once it overruns the avatar's height.
       Body is char-clamped (not CSS line-clamp) because line-clamp creates
       a block formatting context that would break the float-wrap. Visuals
       `clear-both` so they always start on a new row below the float. -->
  <article
    v-else-if="variant === 'quote'"
    class="flow-root bg-white border border-cui-line rounded-2xl p-2.5 cursor-pointer"
  >
    <AppAvatar
      :src="post.clientAvatarUrl"
      :name="post.clientName"
      size="md"
      tone="warm"
      class="float-left mr-3 !rounded-lg"
    />
    <div class="text-sm font-bold text-cui-ink">
      {{ post.clientName
      }}<span class="text-xs text-cui-mute font-normal ml-1.5">
        · {{ formatTimeAgo(post.createdAt) }} · {{ post.bidCount }} bid{{
          post.bidCount === 1 ? '' : 's'
        }}</span
      >
    </div>
    <p class="text-sm text-cui-ink leading-relaxed mt-1.5">{{ quoteBody }}</p>

    <div v-if="visibleVisuals.length" class="grid grid-cols-3 gap-1.5 mt-3 clear-both">
      <div
        v-for="(v, i) in visibleVisuals"
        :key="`${v.kind}-${i}`"
        class="relative aspect-square rounded-[10px] overflow-hidden bg-cui-panel"
      >
        <DemoVisualPlaceholder v-if="v.isDemo" />
        <img
          v-else-if="v.src"
          :src="v.src"
          :alt="v.label ?? ''"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-if="!v.isDemo"
          class="absolute inset-0 mix-blend-multiply opacity-40"
          :style="{ background: v.swatch }"
        />
        <span
          v-if="i === visibleVisuals.length - 1 && extraCount > 0"
          class="absolute inset-0 bg-cui-ink/30 backdrop-blur-md text-white font-bold grid place-items-center text-sm"
        >
          +{{ extraCount }}
        </span>
      </div>
    </div>
  </article>

  <!-- Original card (full + peek) -->
  <article
    v-else
    :class="[
      'bg-white border border-cui-line rounded-[18px] shadow-card cursor-pointer transition-colors hover:border-cui-accent',
      variant === 'full' ? 'p-4' : 'p-3.5',
    ]"
  >
    <!-- Caption (header + body + tags), UP -->
    <header class="flex items-center gap-2.5 mb-2.5">
      <RouterLink
        :to="`/clients/${post.clientId}`"
        class="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-90"
        @click.stop
      >
        <AppAvatar :src="post.clientAvatarUrl" :name="post.clientName" size="sm" tone="warm" />
        <div class="min-w-0">
          <div class="text-xs font-bold text-cui-ink truncate">{{ post.clientName }}</div>
          <div class="text-xs text-cui-mute">{{ formatTimeAgo(post.createdAt) }}</div>
        </div>
      </RouterLink>
      <span
        :class="[
          'ml-auto text-xs font-medium px-2.5 py-1 rounded-lg tracking-wide',
          isOpen ? 'bg-cui-accent/10 text-cui-accent-deep' : 'bg-cui-panel text-cui-body',
        ]"
      >
        {{ budgetText }}
      </span>
    </header>
    <p class="text-sm text-cui-body leading-relaxed mb-2.5">{{ post.body }}</p>
    <div v-if="variant === 'full' && displayTags.length" class="flex flex-wrap gap-1.5 mb-2.5">
      <span
        v-for="tag in displayTags"
        :key="tag"
        class="text-xs font-medium bg-cui-panel text-cui-body px-2.5 py-1 rounded-md"
      >
        {{ tag }}
      </span>
    </div>

    <!-- Visuals, DOWN. Uploaded images + resolved tagged-style visuals. -->
    <div v-if="visibleVisuals.length" class="grid grid-cols-3 gap-1.5 mb-2.5">
      <div
        v-for="(v, i) in visibleVisuals"
        :key="`${v.kind}-${i}`"
        class="relative aspect-square rounded-[12px] overflow-hidden bg-cui-panel"
      >
        <DemoVisualPlaceholder v-if="v.isDemo" />
        <img
          v-else-if="v.src"
          :src="v.src"
          :alt="v.label ?? ''"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-if="!v.isDemo"
          class="absolute inset-0 mix-blend-multiply opacity-40"
          :style="{ background: v.swatch }"
        />
        <span
          v-if="v.kind !== 'upload' && !v.isDemo"
          class="absolute top-1 left-1 text-xs font-medium tracking-wide bg-cui-ink/80 text-white px-1.5 py-0.5 rounded-md uppercase"
        >
          {{ v.kind }}
        </span>
        <span
          v-if="i === visibleVisuals.length - 1 && extraCount > 0"
          class="absolute inset-0 bg-cui-ink/30 backdrop-blur-md text-white font-bold grid place-items-center text-sm"
        >
          +{{ extraCount }}
        </span>
      </div>
    </div>

    <footer class="flex items-center justify-between pt-2.5 border-t border-cui-line">
      <span class="text-xs text-cui-mute font-medium flex items-center gap-1">
        <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 stroke-cui-mute fill-none" stroke-width="2">
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <circle cx="9" cy="7" r="4" />
        </svg>
        {{ post.bidCount }} bid{{ post.bidCount === 1 ? '' : 's' }}
      </span>
      <span
        class="text-xs font-semibold text-cui-accent-deep bg-cui-accent/10 border border-cui-accent/30 px-3 py-1.5 rounded-lg hover:bg-cui-accent/20 hover:border-cui-accent transition-colors"
      >
        View post ›
      </span>
    </footer>
  </article>
</template>

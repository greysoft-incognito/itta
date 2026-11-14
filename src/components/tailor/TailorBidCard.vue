<script setup lang="ts">
import { computed } from 'vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { SewPost } from '@/types/domain';

// The bid board's post card, tui-language rendering of a client's sew
// post. Content parity with what the client composed (brief, visuals,
// tags, budget) but in the tailor chrome, with an explicit bid
// affordance in the footer.
interface Props {
  post: SewPost;
}
const props = defineProps<Props>();

const visuals = computed(() => (props.post.visuals ?? []).slice(0, 3));
const extraVisuals = computed(() => Math.max(0, (props.post.visuals?.length ?? 0) - 3));
</script>

<template>
  <article class="tui-card cursor-pointer hover:bg-tui-panel transition-colors">
    <header class="flex items-center gap-3">
      <AppAvatar
        :src="post.clientAvatarUrl"
        :name="post.clientName"
        size="sm"
        shape="circle"
        tone="tui"
      />
      <div class="min-w-0 flex-1">
        <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
          {{ post.clientName }}
        </div>
        <div class="tui-cap truncate">
          {{ formatTimeAgo(post.createdAt)
          }}<template v-if="post.location"> · {{ post.location }}</template>
        </div>
      </div>
      <span
        :class="[
          'tui-chip shrink-0 tabular-nums',
          !post.budget || post.budget.kind === 'open' ? 'tui-chip-accent' : 'tui-chip-neutral',
        ]"
      >
        {{
          !post.budget || post.budget.kind === 'open'
            ? 'Open bid'
            : formatNaira(post.budget?.amount ?? 0, { compact: true })
        }}
      </span>
    </header>

    <p class="tui-body mt-3 line-clamp-3">{{ post.body }}</p>

    <div v-if="visuals.length" class="flex gap-2 mt-3">
      <div
        v-for="(v, i) in visuals"
        :key="i"
        class="relative w-16 h-16 rounded-lg overflow-hidden bg-tui-panel shrink-0"
      >
        <img
          v-if="v.src"
          :src="v.src"
          :alt="v.label ?? ''"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-else
          class="absolute inset-0 grid place-items-center"
          :style="{ background: v.swatch }"
        >
          <span class="text-xs leading-4 font-semibold text-white/90 px-1 truncate max-w-full">
            {{ v.label ?? '' }}
          </span>
        </div>
        <div
          v-if="i === visuals.length - 1 && extraVisuals"
          class="absolute inset-0 bg-tui-ink/55 grid place-items-center"
        >
          <span class="text-xs leading-4 font-semibold text-white tabular-nums"
            >+{{ extraVisuals }}</span
          >
        </div>
      </div>
    </div>

    <div v-if="post.tags.length" class="tui-cap mt-3 truncate">
      <template v-for="(t, i) in post.tags.slice(0, 4)" :key="t"
        ><template v-if="i">&ensp;</template>#{{ t }}</template
      >
    </div>

    <footer class="flex items-center justify-between mt-3 pt-3 border-t border-tui-line">
      <span class="tui-cap tabular-nums">
        {{ post.bidCount }} bid{{ post.bidCount === 1 ? '' : 's'
        }}<template v-if="post.desiredDeliveryDays">
          · wants it in {{ post.desiredDeliveryDays }}d</template
        >
      </span>
      <span class="text-xs leading-4 font-semibold text-tui-accent inline-flex items-center gap-1">
        Place a bid
        <TIcon name="chevron-right" :size="14" />
      </span>
    </footer>
  </article>
</template>

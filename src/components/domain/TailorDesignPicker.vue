<script setup lang="ts">
// Grid of one tailor's published designs, for picking the one to have sewn.
import { usePagination } from '@/services/alova';
import { tailorsApi } from '@/services/api/tailors';
import { formatNaira } from '@/utils/format';
import { designImageFor } from '@/utils/images';
import type { Design } from '@/types/domain';

const props = defineProps<{ tailorId: string }>();
const selected = defineModel<Design | null>({ required: true });

const {
  data: designs,
  loading,
  error,
  page,
  isLastPage,
  reload,
} = usePagination(
  (page, pageSize) => tailorsApi.designs(props.tailorId, { page, perPage: pageSize }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialData: { data: [], meta: { total: 0 } },
    initialPageSize: 12,
  },
);
</script>

<template>
  <div>
    <div v-if="loading && !designs.length" class="grid grid-cols-2 gap-2.5">
      <div v-for="i in 4" :key="i" class="aspect-[3/4] rounded-[14px] bg-cui-panel animate-pulse" />
    </div>

    <p v-else-if="error && !designs.length" class="text-xs text-cui-body">
      Couldn't load this tailor's designs.
      <button type="button" class="font-bold text-cui-accent underline" @click="reload">
        Retry
      </button>
    </p>

    <p v-else-if="!designs.length" class="text-xs text-cui-body">
      This tailor hasn't published any designs yet. Choose another way to show them what you want.
    </p>

    <template v-else>
      <div class="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Designs">
        <button
          v-for="d in designs"
          :key="d.id"
          type="button"
          role="radio"
          :aria-checked="selected?.id === d.id"
          :class="[
            'rounded-[14px] overflow-hidden border-2 bg-white text-left transition-colors',
            selected?.id === d.id ? 'border-cui-accent' : 'border-cui-line',
          ]"
          @click="selected = d"
        >
          <img
            :src="designImageFor(d)"
            :alt="d.title"
            loading="lazy"
            class="w-full aspect-square object-cover"
          />
          <div class="px-2.5 py-2">
            <div class="text-xs font-bold text-cui-ink truncate">{{ d.title }}</div>
            <div class="text-xs text-cui-mute tabular-nums mt-0.5">{{ formatNaira(d.price) }}</div>
          </div>
        </button>
      </div>
      <button
        v-if="!isLastPage"
        type="button"
        class="mt-3 w-full text-xs font-bold text-cui-accent disabled:opacity-50"
        :disabled="loading"
        @click="page += 1"
      >
        {{ loading ? 'Loading…' : 'Show more' }}
      </button>
    </template>
  </div>
</template>

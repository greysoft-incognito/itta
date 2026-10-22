<script setup lang="ts">
// The tailor's portfolio: the pieces clients see first on their public
// profile. Add, edit, reorder (move up / down) and remove pieces.
defineOptions({ name: 'TailorPortfolioPage' });
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { tailorsApi } from '@/services/api/tailors';
import { portfolioApi, type PortfolioPieceInput } from '@/services/api/portfolio';
import { subscriptionsApi } from '@/services/api/subscriptions';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import type { PortfolioItem } from '@/types/domain';

const auth = useAuthStore();
const ui = useUiStore();

// The public list is keyed by the tailor PROFILE id (auth.user on a tailor).
const tailorId = computed(() => auth.user?.id ?? '');

const {
  data: piecesData,
  loading,
  send: refresh,
} = useRequest(() => tailorsApi.portfolio(tailorId.value), {
  immediate: Boolean(tailorId.value),
});
const pieces = computed<PortfolioItem[]>(() => piecesData.value ?? []);

// ─── Plan allowance (portfolio_items) ───
// quota null = unlimited. The API enforces the cap too (403 plan_limit).
const { data: myPlan } = useRequest(() => subscriptionsApi.myPlan('tailor'), { immediate: true });
const allowance = computed(() => myPlan.value?.allowances.portfolio_items ?? null);
const pieceLimit = computed<number | null>(() => {
  const a = allowance.value;
  if (!a) {
    return null;
  }

  return a.included ? a.quota : 0;
});
const atCap = computed(() => {
  if (pieceLimit.value === null) {
    return false;
  }

  return pieces.value.length >= pieceLimit.value;
});
const allowanceLabel = computed(() => {
  if (!allowance.value) {
    return '';
  }
  if (pieceLimit.value === null) {
    return `${pieces.value.length} pieces · Unlimited`;
  }

  return `${pieces.value.length} of ${pieceLimit.value} pieces`;
});

// ─── Add / edit sheet ───
const showSheet = ref(false);
const editing = ref<PortfolioItem | null>(null);
const photos = ref<string[]>([]);
const garmentTag = ref('');
const caption = ref('');

const { send: doCreate, loading: creating } = useRequest(
  (payload: PortfolioPieceInput) => portfolioApi.create(payload),
  { immediate: false },
);
const { send: doUpdate, loading: updating } = useRequest(
  (id: string, payload: PortfolioPieceInput) => portfolioApi.update(id, payload),
  { immediate: false },
);
const saving = computed(() => creating.value || updating.value);

function openAdd() {
  if (atCap.value) {
    return;
  }
  editing.value = null;
  photos.value = [];
  garmentTag.value = '';
  caption.value = '';
  showSheet.value = true;
}

function openEdit(piece: PortfolioItem) {
  editing.value = piece;
  photos.value = piece.imageUrl ? [piece.imageUrl] : [];
  garmentTag.value = piece.garmentTag ?? '';
  caption.value = piece.caption ?? '';
  showSheet.value = true;
}

async function savePiece() {
  if (saving.value) return;
  if (!photos.value[0]) {
    ui.toast('Add a photo of the piece', 'error');
    return;
  }
  const payload: PortfolioPieceInput = {
    imageUrl: photos.value[0],
    garmentTag: garmentTag.value.trim() || null,
    caption: caption.value.trim() || null,
  };
  try {
    if (editing.value) {
      await doUpdate(editing.value.id, payload);
      ui.toast('Piece updated', 'success');
    } else {
      await doCreate(payload);
      ui.toast('Added to your portfolio', 'success');
    }
    showSheet.value = false;
    await refresh();
  } catch (err) {
    toastUserError(ui, err, 'Could not save the piece');
  }
}

// ─── Reorder ───
const { send: doReorder, loading: reordering } = useRequest(
  (order: string[]) => portfolioApi.reorder(order),
  { immediate: false },
);

async function move(index: number, delta: -1 | 1) {
  const target = index + delta;
  if (reordering.value || target < 0 || target >= pieces.value.length) return;
  const ids = pieces.value.map((p) => p.id);
  [ids[index], ids[target]] = [ids[target]!, ids[index]!];
  try {
    piecesData.value = await doReorder(ids);
  } catch (err) {
    toastUserError(ui, err, 'Could not reorder');
  }
}

// ─── Remove ───
const { send: doDestroy } = useRequest((id: string) => portfolioApi.destroy(id), {
  immediate: false,
});

async function remove(piece: PortfolioItem) {
  if (!window.confirm('Remove this piece from your portfolio?')) return;
  try {
    await doDestroy(piece.id);
    ui.toast('Piece removed', 'success');
    await refresh();
  } catch (err) {
    toastUserError(ui, err, 'Could not remove the piece');
  }
}
</script>

<template>
  <TailorTopBar title="Portfolio" to="/tailor/profile" />

  <section class="px-5 py-6">
    <p class="tui-body">
      Your best work, shown first on your public profile. The first piece leads.
    </p>
    <p v-if="allowanceLabel" class="tui-cap tabular-nums mt-4">{{ allowanceLabel }}</p>
    <button
      type="button"
      :class="['tui-btn tui-btn-primary tui-btn-lg w-full', allowanceLabel ? 'mt-2' : 'mt-4']"
      :disabled="atCap"
      @click="openAdd"
    >
      <TIcon name="plus" :size="18" />
      Add a piece
    </button>
    <p v-if="atCap" class="tui-cap mt-2">
      You’ve reached your plan’s portfolio limit.
      <RouterLink to="/settings/subscription" class="font-semibold text-tui-accent">
        Upgrade
      </RouterLink>
      for more pieces, or remove one to add another.
    </p>
  </section>

  <section class="px-5 pb-10">
    <p v-if="loading && !pieces.length" class="tui-cap text-center py-8">Loading…</p>
    <p v-else-if="!pieces.length" class="tui-cap text-center py-8">
      No pieces yet. Add photos of garments you’ve made.
    </p>
    <ul v-else class="space-y-3">
      <li v-for="(p, i) in pieces" :key="p.id" class="tui-card flex items-center gap-3">
        <div class="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-tui-panel">
          <img
            v-if="p.imageUrl"
            :src="p.imageUrl"
            :alt="p.garmentTag ?? ''"
            class="w-full h-full object-cover"
          />
          <div v-else class="w-full h-full" :style="{ background: p.swatch }" />
        </div>
        <button type="button" class="min-w-0 flex-1 text-left" @click="openEdit(p)">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ p.garmentTag || 'Untitled piece' }}
          </div>
          <div v-if="p.caption" class="tui-cap truncate">{{ p.caption }}</div>
        </button>
        <div class="flex items-center gap-1 shrink-0">
          <button
            type="button"
            class="tui-btn tui-btn-ghost tui-btn-sm"
            :disabled="i === 0 || reordering"
            aria-label="Move up"
            @click="move(i, -1)"
          >
            <TIcon name="chevron-right" :size="16" class="-rotate-90" />
          </button>
          <button
            type="button"
            class="tui-btn tui-btn-ghost tui-btn-sm"
            :disabled="i === pieces.length - 1 || reordering"
            aria-label="Move down"
            @click="move(i, 1)"
          >
            <TIcon name="chevron-right" :size="16" class="rotate-90" />
          </button>
          <button
            type="button"
            class="tui-btn tui-btn-ghost tui-btn-sm text-tui-err"
            aria-label="Remove"
            @click="remove(p)"
          >
            <TIcon name="trash" :size="16" />
          </button>
        </div>
      </li>
    </ul>
  </section>

  <TailorSheet
    v-model="showSheet"
    :title="editing ? 'Edit piece' : 'Add a piece'"
    sub="A clear photo of one garment you made."
  >
    <div class="space-y-4">
      <PhotoUploader v-model="photos" tone="tui" :max="1" kind="design" label="Photo" />
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Garment</span>
        <span class="tui-input">
          <input v-model="garmentTag" type="text" placeholder="e.g. Agbada, Kaftan" />
        </span>
      </label>
      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Caption</span>
        <span class="tui-input">
          <input v-model="caption" type="text" placeholder="Fabric, occasion, anything notable" />
        </span>
      </label>
    </div>
    <button
      type="button"
      class="tui-btn tui-btn-primary tui-btn-lg w-full mt-6"
      :disabled="!photos.length || saving"
      @click="savePiece"
    >
      <span v-if="saving" class="tui-spin" />
      <template v-else>{{ editing ? 'Save changes' : 'Add to portfolio' }}</template>
    </button>
  </TailorSheet>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { fashionerInboxApi, type FashionerInboxItem } from '@/services/api/fashioner-inbox';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira, formatTimeAgo } from '@/utils/format';

const ui = useUiStore();
const { track } = useGamificationTracker();

const route = useRoute();
const router = useRouter();

const item = ref<FashionerInboxItem | null>(null);
const loading = ref(true);
const working = ref(false);

onMounted(async () => {
  loading.value = true;
  item.value = await fashionerInboxApi.detail(route.params.id as string);
  loading.value = false;
});

function trackResponse(itemId: string) {
  track('request-responded', {
    forRole: 'fashioner',
    key: `respond-${itemId}`,
  });
}
async function accept() {
  if (!item.value || working.value) return;
  working.value = true;
  try {
    const id = item.value.id;
    item.value = await fashionerInboxApi.accept(id);
    trackResponse(id);
    ui.toast('Request accepted — Sewee notified', 'success');
    await router.replace('/fashioner/jobs');
  } finally {
    working.value = false;
  }
}
async function decline() {
  if (!item.value || working.value) return;
  working.value = true;
  try {
    const id = item.value.id;
    item.value = await fashionerInboxApi.decline(id);
    trackResponse(id);
    ui.toast('Request declined', 'info');
    await router.replace('/fashioner/requests');
  } finally {
    working.value = false;
  }
}
async function reply() {
  if (!item.value || working.value) return;
  working.value = true;
  try {
    const id = item.value.id;
    item.value = await fashionerInboxApi.reply(id);
    trackResponse(id);
  } finally {
    working.value = false;
  }
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="item">
    <section class="sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
      <BackButton fallback="/fashioner/requests" />
      <h1 class="text-base font-bold text-ink-1">{{ item.fashionId }}</h1>
      <span class="w-9 h-9" />
    </section>

    <!-- Sewee block -->
    <section class="px-5 py-4 border-b border-line">
      <header class="flex items-center gap-3 mb-3">
        <AppAvatar :initials="item.seweeInitials" size="lg" tone="warm" />
        <div class="min-w-0 flex-1">
          <div class="font-display text-lg text-ink-1 truncate">{{ item.seweeName }}</div>
          <div class="text-[11px] text-ink-3">{{ formatTimeAgo(item.createdAt) }}</div>
        </div>
        <span
          v-if="item.status === 'new'"
          class="text-[9px] font-extrabold bg-coral text-white px-2 py-1 rounded-md tracking-wider"
          >NEW</span
        >
        <span
          v-else-if="item.status === 'accepted'"
          class="text-[9px] font-extrabold bg-teal text-white px-2 py-1 rounded-md tracking-wider"
          >ACCEPTED</span
        >
        <span
          v-else-if="item.status === 'replied'"
          class="text-[9px] font-extrabold bg-gold-light text-gold-dark px-2 py-1 rounded-md tracking-wider"
          >REPLIED</span
        >
      </header>
    </section>

    <!-- Brief -->
    <section class="px-5 py-4 border-b border-line">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">BRIEF</h2>
      <p class="text-[15px] text-ink-1 leading-relaxed">{{ item.designSummary }}</p>
      <p v-if="item.notes" class="text-[13px] text-ink-2 leading-relaxed mt-2">{{ item.notes }}</p>
    </section>

    <!-- Specs -->
    <section class="px-5 py-4 border-b border-line">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-3">SPECIFICATIONS</h2>
      <dl class="grid grid-cols-2 gap-4 text-[12px]">
        <div>
          <dt class="text-ink-3 font-semibold">Budget</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ formatNaira(item.budget) }}</dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Timeline</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ item.desiredDeliveryDays }} days</dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Fabric</dt>
          <dd class="text-ink-1 font-bold mt-0.5 capitalize">{{ item.fabricHandling.replace(/-/g, ' ') }}</dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Measurements</dt>
          <dd class="text-ink-1 font-bold mt-0.5">
            {{ item.measurementProfileLabel }}
            <span :class="item.measurementCompletion >= 100 ? 'text-teal' : 'text-coral'">
              · {{ item.measurementCompletion }}%
            </span>
          </dd>
        </div>
      </dl>
    </section>

    <!-- Actions -->
    <section
      v-if="item.status !== 'accepted' && item.status !== 'declined'"
      class="px-5 py-4 grid gap-2.5"
    >
      <AppButton variant="primary" :loading="working" @click="accept">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-white fill-none" stroke-width="2.5" stroke-linecap="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Accept &amp; start order
      </AppButton>
      <div class="flex gap-2.5">
        <button
          type="button"
          class="flex-1 itta-btn itta-btn-ghost"
          :disabled="working"
          @click="reply"
        >
          Reply with questions
        </button>
        <button
          type="button"
          class="flex-1 itta-btn bg-white border border-coral text-coral"
          :disabled="working"
          @click="decline"
        >
          Decline
        </button>
      </div>
    </section>
    <section v-else class="px-5 py-4 text-center text-ink-3 text-sm">
      You {{ item.status }} this request.
    </section>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Request not found.</main>
</template>

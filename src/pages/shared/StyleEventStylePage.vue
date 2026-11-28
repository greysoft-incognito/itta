<script setup lang="ts">
// One style of a Style Day event (`/style-day/:eventId/:styleId`), reached
// from the marketplace banner. The page serves both roles:
//
// - A client sees the price drop, the countdown and the tailors who opted
//   in, picks one and orders. That opens the normal direct sew-request flow
//   with the event price locked in.
// - A tailor sees the same page with a "Join" button instead: opting in puts
//   them on the list clients choose from. They can leave again while the
//   event is live.
//
// Data: styleEventsApi (itta-api StyleEventController).
defineOptions({ name: 'StyleEventStylePage' });
import { computed, onActivated, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import { styleEventsApi } from '@/services/api/style-events';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useNow } from '@/composables/useNow';
import { formatNaira } from '@/utils/format';
import { toastUserError } from '@/utils/user-error';
import { countdownParts, discountPercent, tailorCountLabel } from '@/utils/style-event';
import type { StyleEvent, StyleEventStyle, StyleEventTemplate } from '@/types/style-event';
import type { Tailor } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const now = useNow();

const eventId = computed(() => route.params.eventId as string);
const styleId = computed(() => route.params.styleId as string);

const isTailor = computed(() => auth.role === 'tailor');
const me = computed(() => (isTailor.value ? (auth.user as Tailor | null) : null));

const event = ref<StyleEvent | null>(null);
const style = ref<StyleEventStyle | null>(null);
const loading = ref(true);

async function load(showSkeleton = true) {
  if (showSkeleton) loading.value = true;
  try {
    const res = await styleEventsApi.style(eventId.value, styleId.value);
    event.value = res.event;
    style.value = res.style;
  } catch {
    event.value = null;
    style.value = null;
  } finally {
    loading.value = false;
  }
}
watch([eventId, styleId], () => void load(), { immediate: true });
// Kept-alive page: pick up tailors who joined while it sat in the cache.
onActivated(() => {
  if (!loading.value) void load(false);
});

const BAR_BG: Record<StyleEventTemplate, string> = {
  indigo: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)',
  midnight: 'linear-gradient(135deg, #0f172a 0%, #312e81 100%)',
  gold: 'linear-gradient(135deg, #92400e 0%, #d97706 100%)',
};

const time = computed(() => countdownParts(event.value?.endsAt ?? '', now.value));
const notStarted = computed(
  () => !!event.value && new Date(event.value.startsAt).getTime() > now.value,
);
// Open = published, started and not yet over.
const open = computed(() => !!event.value && !time.value.ended && !notStarted.value);
const percent = computed(() => (style.value ? discountPercent(style.value) : 0));
const participants = computed(() => style.value?.participants ?? []);
const pad = (n: number) => String(n).padStart(2, '0');
const units = computed(() => [
  { key: 'd', value: time.value.days, label: 'days' },
  { key: 'h', value: time.value.hours, label: 'hrs' },
  { key: 'm', value: time.value.minutes, label: 'min' },
  { key: 's', value: time.value.seconds, label: 'sec' },
]);

// ── Client: pick a tailor and order ──
const chosenId = ref<string | null>(null);
const chosen = computed(() => participants.value.find((p) => p.id === chosenId.value) ?? null);

function order() {
  if (!chosen.value || !event.value || !style.value) return;
  void router.push({
    path: '/client/sew-request',
    query: {
      // The flow resolves the tailor by handle when there is one, else by id.
      ...(chosen.value.username
        ? { tailor: chosen.value.username }
        : { tailorId: chosen.value.id }),
      event: event.value.id,
      style: style.value.id,
    },
  });
}

// ── Tailor: join or leave ──
const working = ref(false);

async function toggleParticipation() {
  if (!me.value || !style.value || working.value) return;
  const wasIn = !!style.value.participating;
  working.value = true;
  try {
    // Both calls answer with the refreshed style, so no second fetch is needed.
    const res = wasIn
      ? await styleEventsApi.leave(eventId.value, styleId.value)
      : await styleEventsApi.join(eventId.value, styleId.value);
    event.value = res.event;
    style.value = res.style;
    ui.toast(
      wasIn ? 'You have left this style' : 'You are in. Clients can now order this from you.',
      'success',
    );
  } catch (err) {
    toastUserError(ui, err, 'Could not update your participation. Try again.');
  } finally {
    working.value = false;
  }
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="event && style">
    <header
      class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center gap-3 border-b border-cui-line"
    >
      <BackButton fallback="/marketplace" />
      <h1 class="text-base font-bold text-cui-ink truncate">{{ event.title }}</h1>
    </header>

    <!-- Event strip: countdown in the event's own colours. -->
    <section
      class="px-5 py-3 text-white flex items-center gap-3"
      :style="{ background: BAR_BG[event.template] ?? BAR_BG.indigo }"
    >
      <div class="flex-1 min-w-0">
        <div class="text-[10px] font-semibold tracking-[0.18em] uppercase text-white/80">
          {{ time.ended ? 'Event ended' : notStarted ? 'Starts soon' : 'Ends in' }}
        </div>
        <div v-if="event.tagline" class="text-xs text-white/85 mt-0.5 truncate">
          {{ event.tagline }}
        </div>
      </div>
      <div v-if="open" class="flex items-center gap-1 shrink-0" role="timer">
        <span
          v-for="u in units"
          :key="u.key"
          class="min-w-[40px] px-1.5 py-1 rounded-lg bg-white/[0.16] text-center leading-none"
        >
          <span class="block text-sm font-bold tabular-nums">{{ pad(u.value) }}</span>
          <span class="block text-[8px] uppercase tracking-wider text-white/70 mt-0.5">
            {{ u.label }}
          </span>
        </span>
      </div>
    </section>

    <div class="relative aspect-[4/5] max-h-[460px] w-full bg-cui-panel overflow-hidden">
      <img
        v-if="style.imageUrl"
        :src="style.imageUrl"
        :alt="style.title"
        class="absolute inset-0 w-full h-full object-cover object-top"
      />
      <span
        v-if="percent > 0"
        class="absolute top-3 left-3 bg-cui-accent text-white text-xs font-bold px-2.5 py-1 rounded-full tabular-nums"
      >
        -{{ percent }}%
      </span>
    </div>

    <section class="px-5 pt-5 pb-4 bg-white">
      <h2 class="font-display text-xl font-bold text-cui-ink leading-snug">{{ style.title }}</h2>
      <div class="mt-2 flex items-baseline gap-2">
        <span class="text-2xl font-bold text-cui-ink tabular-nums">
          {{ formatNaira(style.eventPrice) }}
        </span>
        <span
          v-if="style.originalPrice > style.eventPrice"
          class="text-sm text-cui-mute line-through tabular-nums"
        >
          {{ formatNaira(style.originalPrice) }}
        </span>
        <span class="text-xs text-cui-mute">event price</span>
      </div>
      <p class="text-sm text-cui-body leading-relaxed mt-3">
        <template v-if="isTailor">
          Join to sew this style at the event price. Clients who order it during the event choose
          from the tailors who joined, and their request lands in your inbox as usual.
        </template>
        <template v-else>
          Every tailor below has agreed to sew this style at the event price. Pick one, send your
          request with your measurements, and they take it from there.
        </template>
      </p>
    </section>

    <!-- Tailor's own status -->
    <section
      v-if="isTailor && style.participating"
      class="mx-5 mb-3 px-4 py-3 rounded-card bg-cui-accent/10 text-cui-accent-deep text-sm font-semibold flex items-center gap-2"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 fill-none stroke-current shrink-0"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
      You are participating in this style.
    </section>

    <!-- Participating tailors -->
    <section class="section-gap bg-white px-5 py-4 border-t border-cui-line">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-semibold text-cui-ink">
          {{ tailorCountLabel(participants.length) }}
        </h3>
        <span v-if="!isTailor && open && participants.length" class="text-xs text-cui-mute">
          Choose one
        </span>
      </div>

      <p v-if="!participants.length" class="text-sm text-cui-mute leading-relaxed">
        <template v-if="isTailor">No tailor has joined yet. Be the first.</template>
        <template v-else>
          No tailor has joined this style yet. Check back before the event ends.
        </template>
      </p>

      <div v-else class="grid gap-2">
        <component
          :is="!isTailor && open ? 'button' : 'div'"
          v-for="p in participants"
          :key="p.id"
          :type="!isTailor && open ? 'button' : undefined"
          :aria-pressed="!isTailor && open ? chosenId === p.id : undefined"
          :class="[
            'w-full text-left border-[1.5px] rounded-card p-3 flex items-center gap-3 transition-colors',
            chosenId === p.id ? 'border-cui-accent bg-cui-accent/5' : 'border-cui-line bg-white',
            !isTailor && open && 'hover:border-cui-accent',
          ]"
          @click="!isTailor && open && (chosenId = p.id)"
        >
          <AppAvatar :src="p.avatarUrl" :name="p.name" size="md" tone="navy" />
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate">
              {{ p.name }}
              <span v-if="me?.id === p.id" class="text-xs font-medium text-cui-accent">(you)</span>
            </div>
            <div class="text-xs text-cui-mute mt-0.5 truncate">
              <template v-if="p.rating">★ {{ p.rating.toFixed(1) }}</template>
              <template v-if="p.rating && p.reviewCount"> ({{ p.reviewCount }})</template>
              <template v-if="p.rating && p.location"> · </template>
              <template v-if="p.location">{{ p.location }}</template>
            </div>
          </div>
          <span
            v-if="!isTailor && open"
            :class="[
              'w-5 h-5 rounded-full border-2 grid place-items-center flex-shrink-0',
              chosenId === p.id ? 'bg-cui-accent border-cui-accent' : 'border-cui-line',
            ]"
          >
            <svg
              v-if="chosenId === p.id"
              viewBox="0 0 24 24"
              class="w-2.5 h-2.5 stroke-white fill-none"
              stroke-width="3"
              stroke-linecap="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
        </component>
      </div>
    </section>

    <template v-if="open">
      <BottomActionBar
        v-if="isTailor"
        :label="style.participating ? 'Leave this style' : 'Join this Style Day'"
        :variant="style.participating ? 'ghost' : 'primary'"
        :loading="working"
        @click="toggleParticipation"
      />
      <BottomActionBar
        v-else
        :label="chosen ? `Order from ${chosen.name}` : 'Choose a tailor to order'"
        variant="primary"
        :disabled="!chosen"
        @click="order"
      />
    </template>
  </template>

  <template v-else>
    <TopBar title="Style Day" back-fallback="/marketplace" />
    <section class="min-h-[50vh] flex flex-col items-center justify-center text-center px-8 py-10">
      <h1 class="font-display text-xl font-bold text-cui-ink">This event is not available</h1>
      <p class="text-sm text-cui-mute mt-2 max-w-xs leading-relaxed">
        It may have ended or been taken down. The marketplace has what is on now.
      </p>
      <button
        type="button"
        class="mt-6 bg-cui-accent text-white text-sm font-bold py-2.5 px-6 rounded-btn"
        @click="router.replace('/marketplace')"
      >
        Back to marketplace
      </button>
    </section>
  </template>
</template>

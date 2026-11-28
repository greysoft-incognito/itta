<script setup lang="ts">
// Style Day events management: every event (drafts, scheduled, live, ended)
// with its schedule, styles and how many tailors have joined. Creating and
// editing happen on AdminStyleEventPage (/admin/style-events/new, /:id).
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { styleEventsApi } from '@/services/api/style-events';
import { useUiStore } from '@/stores/ui';
import { styleEventStatus } from '@/utils/style-event';
import { toastUserError } from '@/utils/user-error';
import AppToggle from '@/components/ui/AppToggle.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import type { StyleEvent, StyleEventStatus } from '@/types/style-event';

const router = useRouter();
const ui = useUiStore();

const events = ref<StyleEvent[]>([]);
const loading = ref(true);

async function reload() {
  try {
    events.value = await styleEventsApi.adminList();
  } catch (err) {
    toastUserError(ui, err, 'Could not load events.');
  } finally {
    loading.value = false;
  }
}
onMounted(reload);

const STATUS_STYLES: Record<StyleEventStatus, string> = {
  live: 'bg-green-100 text-green-700',
  scheduled: 'bg-gold/20 text-navy-1',
  ended: 'bg-line text-ink-3',
  draft: 'bg-line text-ink-3',
};

function formatWhen(value: string): string {
  return new Date(value).toLocaleString();
}

function tailorTotal(event: StyleEvent): number {
  return event.styles.reduce((sum, s) => sum + s.participantCount, 0);
}

async function setPublished(event: StyleEvent, published: boolean) {
  try {
    // The update replaces the event, so resend it whole with the new flag.
    // Styles go with their ids so their participating tailors are kept.
    await styleEventsApi.adminUpdate(event.id, {
      title: event.title,
      tagline: event.tagline,
      template: event.template,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      published,
      styles: event.styles.map((s) => ({
        id: s.id,
        designId: s.designId,
        fashionId: s.fashionId,
        title: s.title,
        imageUrl: s.imageUrl,
        originalPrice: s.originalPrice,
        eventPrice: s.eventPrice,
      })),
    });
    ui.toast(published ? 'Event published' : 'Event moved to drafts', 'success');
    await reload();
  } catch (err) {
    toastUserError(ui, err, 'That action could not be completed.');
  }
}

const pendingDelete = ref<StyleEvent | null>(null);
const showDeleteConfirm = computed({
  get: () => pendingDelete.value !== null,
  set: (open: boolean) => {
    if (!open) pendingDelete.value = null;
  },
});

async function doDelete() {
  const event = pendingDelete.value;
  pendingDelete.value = null;
  if (!event) return;
  try {
    await styleEventsApi.adminRemove(event.id);
    ui.toast('Event deleted', 'success');
    await reload();
  } catch (err) {
    toastUserError(ui, err, 'That action could not be completed.');
  }
}
</script>

<template>
  <section class="px-8 py-6 max-w-5xl mx-auto">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h1 class="font-display text-2xl font-bold text-navy-1">Style Day events</h1>
        <p class="text-sm text-ink-3 mt-0.5">
          Timed discounts on chosen styles, shown as a banner at the top of the marketplace.
        </p>
      </div>
      <button
        class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn"
        @click="router.push('/admin/style-events/new')"
      >
        + New event
      </button>
    </div>

    <div v-if="loading" class="text-ink-3 text-sm py-6">Loading…</div>

    <div v-else class="bg-white border border-line rounded-card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
          <tr>
            <th class="text-left px-4 py-2.5">Event</th>
            <th class="text-left px-4 py-2.5">Schedule</th>
            <th class="text-left px-4 py-2.5">Status</th>
            <th class="text-left px-4 py-2.5">Tailors</th>
            <th class="text-left px-4 py-2.5">Published</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="event in events" :key="event.id" class="hover:bg-warm/40">
            <td class="px-4 py-3">
              <div class="flex items-center gap-3">
                <div class="flex -space-x-3 shrink-0">
                  <img
                    v-for="s in event.styles.slice(0, 3)"
                    :key="s.id"
                    :src="s.imageUrl"
                    alt=""
                    class="w-10 h-12 object-cover object-top rounded-md border-2 border-white bg-warm"
                  />
                </div>
                <div class="min-w-0">
                  <div class="font-semibold text-ink-1 truncate">{{ event.title }}</div>
                  <div class="text-xs text-ink-3">
                    {{ event.styles.length }} style{{ event.styles.length === 1 ? '' : 's' }} ·
                    <span class="capitalize">{{ event.template }}</span> template
                  </div>
                </div>
              </div>
            </td>
            <td class="px-4 py-3 text-[11px] text-ink-3">
              <div>From {{ formatWhen(event.startsAt) }}</div>
              <div>Until {{ formatWhen(event.endsAt) }}</div>
            </td>
            <td class="px-4 py-3">
              <span
                :class="[
                  'text-[11px] font-bold px-2 py-0.5 rounded-md capitalize',
                  STATUS_STYLES[styleEventStatus(event)],
                ]"
              >
                {{ styleEventStatus(event) }}
              </span>
            </td>
            <td class="px-4 py-3 tabular-nums text-ink-2">{{ tailorTotal(event) }}</td>
            <td class="px-4 py-3">
              <AppToggle
                :model-value="event.published"
                @update:model-value="(value: boolean) => setPublished(event, value)"
              />
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap">
              <button
                class="w-8 h-8 inline-grid place-items-center rounded-lg border border-line bg-white hover:bg-warm text-navy-1"
                aria-label="Edit"
                title="Edit"
                @click="router.push(`/admin/style-events/${event.id}`)"
              >
                <i class="ri-pencil-line" />
              </button>
              <button
                class="w-8 h-8 ml-1 inline-grid place-items-center rounded-lg border border-line bg-white hover:bg-coral-light text-coral"
                aria-label="Delete"
                title="Delete"
                @click="pendingDelete = event"
              >
                <i class="ri-delete-bin-line" />
              </button>
            </td>
          </tr>
          <tr v-if="!events.length">
            <td colspan="6" class="px-4 py-6 text-center text-ink-3">
              No events yet. Create one to put a Style Day banner on the marketplace.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ConfirmSheet
      v-model="showDeleteConfirm"
      title="Delete this event?"
      :body="`${pendingDelete?.title || 'This event'} and its participating tailors will be removed. This cannot be undone.`"
      confirm-label="Delete event"
      variant="danger"
      @confirm="doDelete"
      @cancel="pendingDelete = null"
    />
  </section>
</template>

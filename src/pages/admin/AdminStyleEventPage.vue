<script setup lang="ts">
// Create / edit one Style Day event: name, banner template, schedule, and the
// styles on offer. Styles are picked from the design catalogue; each gets a
// discount that sets its event price. The preview on the right is the exact
// slide the marketplace banner renders.
// `/admin/style-events/new` creates; `/admin/style-events/:id` edits.
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { styleEventsApi } from '@/services/api/style-events';
import { designsApi } from '@/services/api/designs';
import { useUiStore } from '@/stores/ui';
import { useNow } from '@/composables/useNow';
import { formatNaira } from '@/utils/format';
import { designImageFor } from '@/utils/images';
import { discountPercent, priceAfterDiscount } from '@/utils/style-event';
import { toastUserError, userErrorMessage } from '@/utils/user-error';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import StyleDaySlide from '@/components/domain/StyleDaySlide.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import type { StyleEventInput, StyleEventTemplate } from '@/types/style-event';
import type { Design } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const now = useNow();

const id = route.params.id as string | undefined;
const isNew = computed(() => !id);

const TEMPLATES: Array<{ key: StyleEventTemplate; label: string; swatch: string }> = [
  { key: 'indigo', label: 'Indigo', swatch: 'linear-gradient(135deg, #4f46e5, #3730a3)' },
  { key: 'midnight', label: 'Midnight', swatch: 'linear-gradient(135deg, #0f172a, #312e81)' },
  { key: 'gold', label: 'Gold', swatch: 'linear-gradient(135deg, #92400e, #d97706)' },
];

interface StyleRow {
  /** Existing style id (kept across edits so its tailors stay), or a local key. */
  key: string;
  id?: string;
  designId?: string;
  fashionId?: string;
  title: string;
  imageUrl: string;
  originalPrice: number;
  /** Percentage off, 0–95. The event price is derived from it. */
  discount: number;
  participantCount: number;
}

/** ISO timestamp → the `YYYY-MM-DDTHH:mm` a datetime-local input expects (local time). */
function toLocalInput(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

const form = reactive({
  title: 'Style Day',
  tagline: '',
  template: 'indigo' as StyleEventTemplate,
  // A new event defaults to starting now and running for three days.
  startsAt: toLocalInput(new Date().toISOString()),
  endsAt: toLocalInput(new Date(Date.now() + 3 * 86_400_000).toISOString()),
  published: true,
});
const styles = ref<StyleRow[]>([]);

const loading = ref(!!id);
const loadError = ref(false);
const saving = ref(false);
const formError = ref('');

onMounted(async () => {
  if (!id) return;
  try {
    const event = await styleEventsApi.adminGet(id);
    form.title = event.title;
    form.tagline = event.tagline ?? '';
    form.template = event.template;
    form.startsAt = toLocalInput(event.startsAt);
    form.endsAt = toLocalInput(event.endsAt);
    form.published = event.published;
    styles.value = event.styles.map((s) => ({
      key: s.id,
      id: s.id,
      designId: s.designId,
      fashionId: s.fashionId,
      title: s.title,
      imageUrl: s.imageUrl,
      originalPrice: s.originalPrice,
      discount: discountPercent(s),
      participantCount: s.participantCount,
    }));
  } catch {
    loadError.value = true;
  } finally {
    loading.value = false;
  }
});

// A validation message is about the form as it was; clear it on the next edit.
watch([form, styles], () => (formError.value = ''), { deep: true });

const eventPrice = (row: StyleRow) => priceAfterDiscount(row.originalPrice, row.discount);

// ── Styles list ──

function move(index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= styles.value.length) return;
  const next = [...styles.value];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved!);
  styles.value = next;
}

function removeStyle(index: number) {
  styles.value = styles.value.filter((_, i) => i !== index);
  if (previewIndex.value >= styles.value.length) previewIndex.value = 0;
}

// ── Design picker ──

const search = ref('');
const results = ref<Design[]>([]);
const searching = ref(false);
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let searchSeq = 0;

async function runSearch() {
  const seq = ++searchSeq;
  searching.value = true;
  try {
    const res = await designsApi.list({ search: search.value.trim() || undefined, perPage: 8 });
    if (seq === searchSeq) results.value = res.data ?? [];
  } catch {
    if (seq === searchSeq) results.value = [];
  } finally {
    if (seq === searchSeq) searching.value = false;
  }
}
watch(search, () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => void runSearch(), 250);
});
onMounted(() => void runSearch());

const isAdded = (d: Design) => styles.value.some((s) => s.designId === d.id);

function addDesign(d: Design) {
  if (isAdded(d)) return;
  styles.value = [
    ...styles.value,
    {
      key: `new-${d.id}`,
      designId: d.id,
      fashionId: d.fashionId,
      title: d.title,
      imageUrl: designImageFor(d),
      originalPrice: d.price,
      discount: 20,
      participantCount: 0,
    },
  ];
  previewIndex.value = styles.value.length - 1;
}

// ── Preview ──

const previewIndex = ref(0);
const previewRow = computed(() => styles.value[previewIndex.value] ?? null);
const previewEvent = computed(() => ({
  id: id ?? 'preview',
  title: form.title.trim() || 'Style Day',
  tagline: form.tagline,
  template: form.template,
  endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : new Date().toISOString(),
}));

// ── Save / delete ──

function validate(): string {
  if (!form.title.trim()) return 'Give the event a name.';
  if (!form.startsAt || !form.endsAt) return 'Set when the event starts and ends.';
  if (new Date(form.endsAt).getTime() <= new Date(form.startsAt).getTime()) {
    return 'The end time must be after the start time.';
  }
  if (!styles.value.length) return 'Add at least one style.';
  for (const row of styles.value) {
    if (!row.title.trim()) return 'Every style needs a name.';
    if (!(row.originalPrice > 0)) return `Set a price for "${row.title}".`;
    if (!(row.discount > 0)) return `Set a discount for "${row.title}".`;
  }
  return '';
}

async function save() {
  formError.value = validate();
  if (formError.value || saving.value) return;
  saving.value = true;
  const input: StyleEventInput = {
    title: form.title,
    tagline: form.tagline,
    template: form.template,
    startsAt: new Date(form.startsAt).toISOString(),
    endsAt: new Date(form.endsAt).toISOString(),
    published: form.published,
    styles: styles.value.map((row) => ({
      id: row.id,
      designId: row.designId,
      fashionId: row.fashionId,
      title: row.title,
      imageUrl: row.imageUrl,
      originalPrice: Number(row.originalPrice),
      eventPrice: eventPrice(row),
    })),
  };
  try {
    if (id) {
      await styleEventsApi.adminUpdate(id, input);
    } else {
      await styleEventsApi.adminCreate(input);
    }
    ui.toast(
      form.published ? 'Event saved. It shows on the marketplace while live.' : 'Draft saved',
      'success',
    );
    await router.push('/admin/style-events');
  } catch (err) {
    // Show the server's reason (e.g. a validation message) when it gives one.
    formError.value = userErrorMessage(err, 'The event could not be saved. Try again.');
  } finally {
    saving.value = false;
  }
}

const showDeleteConfirm = ref(false);
async function doDelete() {
  showDeleteConfirm.value = false;
  if (!id) return;
  try {
    await styleEventsApi.adminRemove(id);
    ui.toast('Event deleted', 'success');
    await router.push('/admin/style-events');
  } catch (err) {
    toastUserError(ui, err, 'That action could not be completed.');
  }
}
</script>

<template>
  <section class="max-w-6xl px-8 py-6 mx-auto">
    <div v-if="loading" class="py-10 text-sm text-ink-3">Loading…</div>

    <div v-else-if="loadError" class="py-10">
      <AdminPageHeader title="Event not found" back="/admin/style-events" />
      <p class="text-sm text-ink-3">This event may have been deleted.</p>
    </div>

    <template v-else>
      <AdminPageHeader
        :title="isNew ? 'New Style Day event' : form.title || 'Edit event'"
        sub="A timed discount on chosen styles, shown at the top of the marketplace."
        back="/admin/style-events"
      >
        <template #actions>
          <button
            v-if="!isNew"
            class="px-3 py-2 text-sm font-bold text-coral"
            @click="showDeleteConfirm = true"
          >
            Delete
          </button>
          <button
            class="px-4 py-2 text-sm font-bold text-white bg-navy-1 rounded-btn disabled:opacity-50"
            :disabled="saving"
            @click="save"
          >
            {{ form.published ? (isNew ? 'Post event' : 'Save changes') : 'Save draft' }}
          </button>
        </template>
      </AdminPageHeader>

      <p
        v-if="formError"
        class="px-3 py-2 mb-4 text-sm font-semibold border text-coral bg-coral/10 border-coral/30 rounded-btn"
      >
        {{ formError }}
      </p>

      <div class="grid grid-cols-[1fr_390px] gap-6 items-start">
        <div class="grid gap-6 min-w-0">
          <!-- Details -->
          <div class="grid gap-4 p-5 bg-white border border-line rounded-card">
            <h2 class="text-xs font-semibold tracking-wider uppercase text-ink-3">Event</h2>

            <label class="grid gap-1 text-sm">
              <span class="text-xs font-bold text-ink-2">Name</span>
              <input
                v-model="form.title"
                maxlength="40"
                placeholder="Style Day"
                class="px-3 py-2 text-sm bg-white border border-line rounded-btn"
              />
            </label>

            <label class="grid gap-1 text-sm">
              <span class="text-xs font-bold text-ink-2">Tagline (optional)</span>
              <input
                v-model="form.tagline"
                maxlength="80"
                placeholder="e.g. Three signature looks, one price drop"
                class="px-3 py-2 text-sm bg-white border border-line rounded-btn"
              />
            </label>

            <div>
              <span class="block mb-1.5 text-xs font-bold text-ink-2">Banner template</span>
              <div class="flex gap-2">
                <button
                  v-for="t in TEMPLATES"
                  :key="t.key"
                  type="button"
                  :aria-pressed="form.template === t.key"
                  :class="[
                    'flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-btn border-2 text-sm font-semibold',
                    form.template === t.key
                      ? 'border-navy-1 text-navy-1'
                      : 'border-line text-ink-2',
                  ]"
                  @click="form.template = t.key"
                >
                  <span class="w-7 h-7 rounded-md" :style="{ background: t.swatch }" />
                  {{ t.label }}
                </button>
              </div>
            </div>
          </div>

          <!-- Schedule -->
          <div class="grid gap-4 p-5 bg-white border border-line rounded-card">
            <h2 class="text-xs font-semibold tracking-wider uppercase text-ink-3">Schedule</h2>
            <div class="grid max-w-lg grid-cols-2 gap-4">
              <label class="grid gap-1">
                <span class="text-[11px] text-ink-3">Starts</span>
                <input
                  v-model="form.startsAt"
                  type="datetime-local"
                  class="px-2 py-2 text-sm bg-white border border-line rounded-btn"
                />
              </label>
              <label class="grid gap-1">
                <span class="text-[11px] text-ink-3">Ends</span>
                <input
                  v-model="form.endsAt"
                  type="datetime-local"
                  class="px-2 py-2 text-sm bg-white border border-line rounded-btn"
                />
              </label>
            </div>
            <div class="flex items-center justify-between">
              <div>
                <span class="block text-sm font-bold text-ink-2">Published</span>
                <span class="block text-[11px] text-ink-3">
                  Off keeps it as a draft. On shows the banner between the start and end times.
                </span>
              </div>
              <AppToggle v-model="form.published" />
            </div>
          </div>

          <!-- Styles -->
          <div class="grid gap-4 p-5 bg-white border border-line rounded-card">
            <div>
              <h2 class="text-xs font-semibold tracking-wider uppercase text-ink-3">
                Styles on offer ({{ styles.length }})
              </h2>
              <p class="text-[11px] text-ink-3 mt-0.5">
                Each style is one slide in the banner, in this order. Add as many as the event
                needs.
              </p>
            </div>

            <div v-if="styles.length" class="grid gap-2">
              <div
                v-for="(row, index) in styles"
                :key="row.key"
                :class="[
                  'flex items-center gap-3 p-2.5 border rounded-btn cursor-pointer',
                  previewIndex === index ? 'border-navy-1 bg-warm/40' : 'border-line',
                ]"
                @click="previewIndex = index"
              >
                <div class="flex flex-col gap-1 shrink-0">
                  <button
                    class="w-6 h-5 grid place-items-center rounded border border-line bg-white hover:bg-warm disabled:opacity-30"
                    aria-label="Move up"
                    :disabled="index === 0"
                    @click.stop="move(index, -1)"
                  >
                    <i class="ri-arrow-up-s-line" />
                  </button>
                  <button
                    class="w-6 h-5 grid place-items-center rounded border border-line bg-white hover:bg-warm disabled:opacity-30"
                    aria-label="Move down"
                    :disabled="index === styles.length - 1"
                    @click.stop="move(index, 1)"
                  >
                    <i class="ri-arrow-down-s-line" />
                  </button>
                </div>
                <img
                  :src="row.imageUrl"
                  alt=""
                  class="w-12 h-[60px] object-cover object-top rounded-md border border-line bg-warm shrink-0"
                />
                <div class="grid flex-1 min-w-0 gap-1.5">
                  <input
                    v-model="row.title"
                    maxlength="60"
                    aria-label="Style name"
                    class="w-full px-2 py-1.5 text-sm font-semibold bg-white border border-line rounded-btn"
                    @click.stop
                  />
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
                    <label class="flex items-center gap-1" @click.stop>
                      Price ₦
                      <input
                        v-model.number="row.originalPrice"
                        type="number"
                        min="0"
                        step="500"
                        class="w-24 px-2 py-1 text-sm bg-white border border-line rounded-btn text-ink-1"
                      />
                    </label>
                    <label class="flex items-center gap-1" @click.stop>
                      Discount
                      <input
                        v-model.number="row.discount"
                        type="number"
                        min="1"
                        max="95"
                        class="w-16 px-2 py-1 text-sm bg-white border border-line rounded-btn text-ink-1"
                      />
                      %
                    </label>
                    <span>
                      Event price
                      <strong class="text-ink-1 tabular-nums">{{
                        formatNaira(eventPrice(row))
                      }}</strong>
                    </span>
                    <span v-if="row.participantCount">
                      · {{ row.participantCount }} tailor{{ row.participantCount === 1 ? '' : 's' }}
                      joined
                    </span>
                  </div>
                </div>
                <button
                  class="w-8 h-8 inline-grid place-items-center rounded-lg border border-line bg-white hover:bg-coral-light text-coral shrink-0"
                  aria-label="Remove style"
                  title="Remove"
                  @click.stop="removeStyle(index)"
                >
                  <i class="ri-delete-bin-line" />
                </button>
              </div>
            </div>
            <p v-else class="text-sm text-ink-3">
              No styles yet. Pick some from the designs below.
            </p>

            <!-- Picker -->
            <div class="pt-4 border-t border-line">
              <span class="block mb-1.5 text-xs font-bold text-ink-2">Add a style</span>
              <input
                v-model="search"
                type="search"
                placeholder="Search designs by name…"
                class="w-full px-3 py-2 text-sm bg-white border border-line rounded-btn"
              />
              <div v-if="searching && !results.length" class="py-3 text-sm text-ink-3">
                Searching…
              </div>
              <div v-else-if="!results.length" class="py-3 text-sm text-ink-3">
                No designs match that search.
              </div>
              <div v-else class="grid grid-cols-2 gap-2 mt-2">
                <button
                  v-for="d in results"
                  :key="d.id"
                  type="button"
                  :disabled="isAdded(d)"
                  class="flex items-center gap-2.5 p-2 text-left border border-line rounded-btn hover:bg-warm/50 disabled:opacity-50 disabled:hover:bg-white"
                  @click="addDesign(d)"
                >
                  <img
                    :src="designImageFor(d)"
                    alt=""
                    class="w-10 h-12 object-cover object-top rounded-md bg-warm shrink-0"
                  />
                  <span class="flex-1 min-w-0">
                    <span class="block text-sm font-semibold truncate text-ink-1">
                      {{ d.title }}
                    </span>
                    <span class="block text-[11px] text-ink-3 truncate">
                      {{ formatNaira(d.price) }} · {{ d.providerName }}
                    </span>
                  </span>
                  <span class="text-xs font-bold shrink-0 text-navy-1">
                    {{ isAdded(d) ? 'Added' : '+ Add' }}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Live preview: the same slide the marketplace renders. -->
        <div class="sticky top-6">
          <h2 class="mb-2 text-xs font-semibold tracking-wider uppercase text-ink-3">
            Banner preview
          </h2>
          <div class="overflow-hidden border border-line rounded-card">
            <StyleDaySlide
              v-if="previewRow"
              preview
              :event="previewEvent"
              :item="{
                id: previewRow.key,
                title: previewRow.title || 'Style name',
                imageUrl: previewRow.imageUrl,
                originalPrice: Number(previewRow.originalPrice) || 0,
                eventPrice: eventPrice(previewRow),
                participantCount: previewRow.participantCount,
              }"
              :now="now"
            />
            <div v-else class="grid h-40 text-sm place-items-center text-ink-3 bg-warm">
              Add a style to see the banner.
            </div>
          </div>
          <p class="text-[11px] text-ink-3 mt-2 leading-relaxed">
            Click a style on the left to preview its slide. Tailors join from the app once the event
            is live; the count on the banner updates as they do.
          </p>
        </div>
      </div>
    </template>
  </section>

  <ConfirmSheet
    v-model="showDeleteConfirm"
    title="Delete this event?"
    :body="`${form.title || 'This event'} and its participating tailors will be removed. This cannot be undone.`"
    confirm-label="Delete event"
    variant="danger"
    @confirm="doDelete"
    @cancel="showDeleteConfirm = false"
  />
</template>

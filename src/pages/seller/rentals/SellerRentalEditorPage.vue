<script setup lang="ts">
// Shared create + edit form for a seller's rental item. Mounted at:
//   /seller/rentals/new        → create
//   /seller/rentals/:id/edit   → edit (pre-fills from the store)
// On save: create or update via the store, toast, route back to the
// item detail (or to the list if create).
defineOptions({ name: 'SellerRentalEditorPage' });
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { rentalsApi } from '@/services/api/rentals';
import { useUiStore } from '@/stores/ui';
import type { RentalCategory } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const editingId = computed(() => (route.params.id as string | undefined) ?? null);
const isEdit = computed(() => !!editingId.value);

const name = ref('');
const description = ref('');
const category = ref<RentalCategory>('dress');
// Number inputs use string refs so AppInput's string modelValue stays
// happy; values are coerced via Number() at save time + validated > 0.
const pricePerDay = ref('');
const deposit = ref('');
const minDays = ref('1');
const maxDays = ref('7');
const images = ref<string[]>([]);

const CATEGORIES: { key: RentalCategory; label: string }[] = [
  { key: 'dress', label: 'Dress' },
  { key: 'suit', label: 'Suit' },
  { key: 'traditional', label: 'Traditional' },
  { key: 'jewelry', label: 'Jewellery' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'bag', label: 'Bag' },
  { key: 'accessory', label: 'Accessory' },
];

// Edit mode: fetch the seller's own item and pre-fill the form once it loads.
const { data: existing } = useRequest(() => rentalsApi.sellerItem(editingId.value as string), {
  immediate: isEdit.value,
});

watch(
  existing,
  (item) => {
    if (!item) return;
    name.value = item.name;
    description.value = item.description;
    category.value = item.category;
    pricePerDay.value = String(item.pricePerDay);
    deposit.value = String(item.deposit);
    minDays.value = String(item.minDays);
    maxDays.value = String(item.maxDays);
    if (item.imageUrl) images.value = [item.imageUrl];
  },
  { immediate: true },
);

const canSave = computed(
  () =>
    name.value.trim().length > 1 &&
    description.value.trim().length > 5 &&
    Number(pricePerDay.value) > 0 &&
    Number(deposit.value) > 0 &&
    Number(minDays.value) > 0 &&
    Number(maxDays.value) >= Number(minDays.value),
);

const { send: sendCreate, loading: creating } = useRequest(rentalsApi.createItem, {
  immediate: false,
});
const { send: sendUpdate, loading: updating } = useRequest(
  (id: string, payload) => rentalsApi.updateItem(id, payload),
  { immediate: false },
);
const saving = computed(() => creating.value || updating.value);

async function save() {
  if (!canSave.value || saving.value) return;
  const payload = {
    name: name.value.trim(),
    description: description.value.trim(),
    category: category.value,
    pricePerDay: Number(pricePerDay.value),
    deposit: Number(deposit.value),
    minDays: Number(minDays.value),
    maxDays: Number(maxDays.value),
    imageUrl: images.value[0],
  };
  try {
    if (isEdit.value && editingId.value) {
      const updated = await sendUpdate(editingId.value, payload);
      ui.toast('Rental item updated', 'success');
      void router.replace(`/seller/rentals/${updated.id}`);
    } else {
      const created = await sendCreate(payload);
      ui.toast('Rental item listed', 'success');
      void router.replace(`/seller/rentals/${created.id}`);
    }
  } catch (err) {
    toastUserError(ui, err, 'Could not save');
  }
}
</script>

<template>
  <TopBar
    :title="isEdit ? 'Edit rental item' : 'New rental item'"
    back-fallback="/seller/rentals"
  />

  <section class="px-5 py-4 bg-white grid gap-3">
    <AppInput v-model="name" label="Name" placeholder="e.g. Pearl Royal Tiara" />

    <div>
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Description</label>
      <textarea
        v-model="description"
        rows="4"
        placeholder="What's included, condition, sizing, anything the renter should know."
        class="w-full bg-white border border-line rounded-card px-3.5 py-2.5 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20 resize-none"
      />
    </div>

    <div>
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Category</label>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="c in CATEGORIES"
          :key="c.key"
          type="button"
          :class="[
            'text-[12px] font-bold px-3 py-1.5 rounded-md transition-colors',
            category === c.key ? 'bg-navy-1 text-white' : 'bg-warm text-ink-2 hover:bg-warm/70',
          ]"
          @click="category = c.key"
        >
          {{ c.label }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <AppInput v-model="pricePerDay" label="Price / day (₦)" type="number" placeholder="8500" />
      <AppInput
        v-model="deposit"
        label="Refundable deposit (₦)"
        type="number"
        placeholder="45000"
      />
    </div>

    <div class="grid grid-cols-2 gap-3">
      <AppInput v-model="minDays" label="Min rental (days)" type="number" placeholder="1" />
      <AppInput v-model="maxDays" label="Max rental (days)" type="number" placeholder="7" />
    </div>

    <div>
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Photo</label>
      <PhotoUploader v-model="images" :max="1" />
    </div>
  </section>

  <section class="px-5 py-4 bg-white">
    <AppButton variant="primary" :disabled="!canSave" :loading="saving" @click="save">
      {{ isEdit ? 'Save changes' : 'List for rent' }}
    </AppButton>
  </section>
</template>

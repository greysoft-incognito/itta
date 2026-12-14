<script setup lang="ts">
// Pick a delivery address (or add one). Emits the chosen address id; the parent
// decides what happens next (checkout, or attaching it to a sew request).
import CountrySelect from '@/components/ui/CountrySelect.vue';
import { DEFAULT_COUNTRY, regionsFor } from '@/utils/countries';
import { computed, ref, watch } from 'vue';
import { useRequest } from '@/services/alova';
import { addressesApi, type AddressInput } from '@/services/api/addresses';
import { useUiStore } from '@/stores/ui';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { toastUserError } from '@/utils/user-error';

const props = withDefaults(defineProps<{ modelValue: boolean; confirmLabel?: string }>(), {
  confirmLabel: 'Continue to payment',
});
const emit = defineEmits<{ 'update:modelValue': [v: boolean]; select: [addressId: string] }>();

const ui = useUiStore();

const {
  data: addresses,
  loading,
  send: loadAddresses,
} = useRequest(() => addressesApi.list(), {
  immediate: false,
  initialData: [],
});

const selectedId = ref<string | null>(null);
const adding = ref(false);
// Set when the address list itself couldn't be fetched. Without this the
// sheet rendered empty mid-checkout (no list, no add-form, no message)
// because the rejection escaped to the console-only global handler.
const loadFailed = ref(false);

interface AddressForm {
  recipientName: string;
  phone: string;
  line1: string;
  city: string;
  country: string;
  state: string;
  label: string;
}
const blank = (): AddressForm => ({
  recipientName: '',
  phone: '',
  line1: '',
  city: '',
  country: DEFAULT_COUNTRY,
  state: '',
  label: 'Home',
});
const form = ref<AddressForm>(blank());
const regions = computed(() => regionsFor(form.value.country));
function selectCountry(country: string) {
  form.value.country = country;
  form.value.state = '';
}

// Load addresses each time the sheet opens; preselect the default.
watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return;
    loadFailed.value = false;
    try {
      await loadAddresses();
    } catch (error) {
      // Never dead-end the checkout: say what happened, offer a retry, and
      // still let them type an address in so they can complete the order.
      console.error('[itta:address:list]', error);
      loadFailed.value = true;
      adding.value = true;
      selectedId.value = null;
      return;
    }
    const list = addresses.value;
    adding.value = list.length === 0;
    selectedId.value = (list.find((a) => a.isDefault) ?? list[0])?.id ?? null;
  },
);

/** Retry the list after a failed load. */
async function retryLoad(): Promise<void> {
  loadFailed.value = false;
  try {
    await loadAddresses();
    const list = addresses.value;
    adding.value = list.length === 0;
    selectedId.value = (list.find((a) => a.isDefault) ?? list[0])?.id ?? null;
  } catch (error) {
    console.error('[itta:address:list]', error);
    loadFailed.value = true;
    adding.value = true;
  }
}

const { send: createAddress, loading: creating } = useRequest(
  (body: AddressInput) => addressesApi.create(body),
  {
    immediate: false,
  },
);

async function saveNewAddress(): Promise<void> {
  if (!form.value.line1 || !form.value.city || !form.value.state) {
    ui.toast('Enter at least street, city and state', 'error');
    return;
  }
  try {
    const created = await createAddress({ ...form.value, isDefault: addresses.value.length === 0 });
    await loadAddresses();
    selectedId.value = created.id;
    adding.value = false;
    form.value = blank();
  } catch (error) {
    toastUserError(ui, error, 'Could not save that address.', 'address:create');
  }
}

function confirm(): void {
  if (!selectedId.value) {
    ui.toast('Select a delivery address', 'error');
    return;
  }
  emit('select', selectedId.value);
  emit('update:modelValue', false);
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Delivery address"
    sub="Where should this order be delivered?"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="loading" class="text-cui-mute text-sm py-4">Loading addresses…</div>

    <template v-else>
      <!-- Couldn't reach the saved addresses: be honest, offer a retry, and
           fall through to the form so checkout can still be completed. -->
      <div
        v-if="loadFailed"
        class="mb-3 px-3.5 py-3 rounded-card bg-cui-warn/10 border border-cui-warn/25"
      >
        <div class="text-xs font-bold text-cui-ink">Couldn't load your saved addresses</div>
        <p class="text-xs text-cui-body mt-0.5 leading-relaxed">
          Enter one below to keep going, or try again.
        </p>
        <button type="button" class="text-xs font-bold text-cui-accent mt-1.5" @click="retryLoad">
          Try again
        </button>
      </div>

      <!-- Saved addresses -->
      <div v-if="!adding" class="grid gap-2 max-h-[280px] overflow-y-auto pr-1">
        <button
          v-for="a in addresses"
          :key="a.id"
          type="button"
          :class="[
            'p-3 rounded-card border text-left transition-colors',
            selectedId === a.id
              ? 'border-cui-accent bg-cui-accent/5'
              : 'border-cui-line hover:border-cui-accent',
          ]"
          @click="selectedId = a.id"
        >
          <div class="text-sm font-bold text-cui-ink">
            {{ a.label || a.recipientName || 'Address' }}
            <span
              v-if="a.isDefault"
              class="text-[10px] leading-4 font-medium text-cui-accent-deep bg-cui-accent/10 px-1.5 rounded ml-1"
              >DEFAULT</span
            >
          </div>
          <div class="text-xs text-cui-body mt-0.5">{{ a.line1 }}, {{ a.city }}, {{ a.state }}</div>
        </button>

        <button
          type="button"
          class="text-sm font-bold text-cui-accent py-2 text-left"
          @click="adding = true"
        >
          + Add a new address
        </button>
      </div>

      <!-- New-address form -->
      <div v-else class="grid gap-2.5">
        <AppInput v-model="form.recipientName" label="Recipient name" placeholder="Full name" />
        <AppInput v-model="form.phone" label="Phone" placeholder="080…" />
        <AppInput v-model="form.line1" label="Street address" placeholder="House no, street" />
        <div class="grid grid-cols-2 gap-2.5">
          <AppInput v-model="form.city" label="City" />
          <label class="block text-sm"
            >Country
            <CountrySelect :model-value="form.country" @update:model-value="selectCountry" />
          </label>
          <label v-if="regions.length" class="block text-sm"
            >State / province
            <select
              v-model="form.state"
              class="w-full rounded-btn border border-cui-line bg-white px-4 py-3"
            >
              <option disabled value="">Select state or province</option>
              <option v-for="name in regions" :key="name">{{ name }}</option>
            </select>
          </label>
          <AppInput v-else v-model="form.state" label="State / region" />
        </div>
        <div class="flex gap-2">
          <AppButton variant="primary" class="flex-1" :disabled="creating" @click="saveNewAddress">
            {{ creating ? 'Saving…' : 'Save address' }}
          </AppButton>
          <button
            v-if="addresses.length && !loadFailed"
            type="button"
            class="itta-btn itta-btn-ghost"
            @click="adding = false"
          >
            Cancel
          </button>
        </div>
      </div>

      <AppButton
        v-if="!adding"
        variant="primary"
        class="mt-4"
        :disabled="!selectedId"
        @click="confirm"
      >
        {{ confirmLabel }}
      </AppButton>
    </template>
  </AppBottomSheet>
</template>

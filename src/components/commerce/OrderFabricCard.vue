<script setup lang="ts">
// The client's fabric purchase on a paid sew order: buy the picked fabric and
// ship it to the tailor, or follow the purchase once it exists.
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import AppButton from '@/components/ui/AppButton.vue';
import QuantityStepper from '@/components/ui/QuantityStepper.vue';
import FabricPickerSheet from './FabricPickerSheet.vue';
import FabricSummary from './FabricSummary.vue';
import { useMarketCheckout } from '@/composables/useMarketCheckout';
import { marketApi } from '@/services/api/market';
import { RequestException } from '@/Exceptions/RequestException';
import { formatNaira } from '@/utils/format';
import type { OrderDirectRequest, RequestFabric } from '@/types/domain';

const props = defineProps<{
  request: OrderDirectRequest;
  tailorId: string;
  tailorName: string;
}>();
const emit = defineEmits<{ placed: [] }>();

const { busy, buy } = useMarketCheckout();

const fabric = ref<RequestFabric | null>(null);
const unavailable = ref(false);
const showPicker = ref(false);
const purchase = computed(() => props.request.fabricOrder);

/** Show the fabric at its current price; it may have changed since it was picked. */
async function use(picked: RequestFabric | null): Promise<void> {
  fabric.value = picked ? { ...picked } : null;
  unavailable.value = false;
  if (!picked || purchase.value) return;

  try {
    const { price } = await marketApi.detail(picked.listingId);
    if (fabric.value?.listingId === picked.listingId) fabric.value.unitPrice = price;
  } catch (error) {
    unavailable.value = error instanceof RequestException && error.statusCode === 404;
  }
}

watch(
  () => props.request.fabric?.listingId,
  () => void use(props.request.fabric),
  { immediate: true },
);

async function pay() {
  if (!fabric.value || busy.value) return;

  const placed = await buy({
    items: [
      {
        listingId: fabric.value.listingId,
        quantity: fabric.value.quantity,
        variant: fabric.value.variant ? { ...fabric.value.variant } : null,
      },
    ],
    shipToProviderId: props.tailorId,
    sewRequestId: props.request.id,
  });

  if (placed) emit('placed');
}
</script>

<template>
  <section class="px-5 py-4 bg-white border-b border-cui-line">
    <template v-if="purchase">
      <h2 class="text-sm font-bold text-cui-ink">Fabric</h2>
      <p class="text-sm text-cui-body mt-1">
        {{
          purchase.status === 'pending_payment'
            ? 'Your fabric order is waiting for payment.'
            : `Your fabric is on order for ${tailorName}.`
        }}
      </p>
      <RouterLink
        :to="`/purchases/${purchase.id}`"
        class="inline-block mt-2 text-sm font-bold text-cui-accent"
      >
        {{ purchase.status === 'pending_payment' ? 'Finish paying' : 'View fabric order' }} ›
      </RouterLink>
    </template>

    <template v-else>
      <h2 class="text-sm font-bold text-cui-ink">Next: buy your fabric</h2>
      <p class="text-sm text-cui-body mt-1">
        {{ tailorName }} starts once it arrives. The seller ships it straight to them.
      </p>

      <div v-if="fabric" class="mt-3">
        <FabricSummary :fabric="fabric" />
        <p v-if="unavailable" class="text-sm text-cui-err mt-2">
          This fabric is no longer on sale. Pick another one.
        </p>
        <div v-else class="flex items-center justify-between mt-3">
          <span class="text-xs font-bold text-cui-body"
            >Quantity ({{ fabric.unit ?? 'unit' }})</span
          >
          <QuantityStepper v-model="fabric.quantity" />
        </div>
      </div>

      <AppButton v-if="fabric && !unavailable" class="mt-3" :loading="busy" @click="pay">
        Buy fabric · {{ formatNaira(fabric.unitPrice * fabric.quantity) }}
      </AppButton>
      <AppButton
        :variant="fabric && !unavailable ? 'ghost' : 'primary'"
        class="mt-2"
        :disabled="busy"
        @click="showPicker = true"
      >
        {{ fabric ? 'Pick another fabric' : 'Browse fabrics' }}
      </AppButton>
      <FabricPickerSheet v-model="showPicker" @select="use" />
    </template>
  </section>
</template>

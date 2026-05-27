<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import FullScreenStep from '@/components/layout/FullScreenStep.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { sewPostsApi } from '@/services/api/sew-posts';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const step = ref(1);
const total = 3;

// Form state
const body = ref('');
const tagInput = ref('');
const tags = ref<string[]>([]);
const budgetKind = ref<'fixed' | 'open'>('fixed');
const budgetAmount = ref<string>('40000');
const deliveryDays = ref<string>('14');
const location = ref('');
const submitting = ref(false);

const popularTags = [
  'Agbada',
  'Senator',
  'Gown',
  'Kaftan',
  'Bridal',
  'Aso-Oke',
  'Aso-ebi',
  'Wedding',
  'Quick',
  'Lace',
  'Isiagu',
];

function addTag(t: string) {
  const clean = t.trim();
  if (!clean) return;
  if (tags.value.includes(clean)) return;
  if (tags.value.length >= 6) return;
  tags.value.push(clean);
  tagInput.value = '';
}
function removeTag(t: string) {
  tags.value = tags.value.filter((x) => x !== t);
}
function onTagKey(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    addTag(tagInput.value);
  }
}

function canAdvance(): boolean {
  if (step.value === 1) return body.value.trim().length >= 20;
  if (step.value === 2) {
    if (budgetKind.value === 'fixed' && !(Number(budgetAmount.value) > 0)) return false;
    if (!(Number(deliveryDays.value) > 0)) return false;
    return true;
  }
  return true;
}

function next() {
  if (!canAdvance()) return;
  if (step.value < total) {
    step.value++;
    window.scrollTo({ top: 0 });
  }
}
function back() {
  if (step.value > 1) {
    step.value--;
    window.scrollTo({ top: 0 });
  } else {
    router.back();
  }
}

async function submit() {
  if (submitting.value || !canAdvance()) return;
  submitting.value = true;
  try {
    const post = await sewPostsApi.create({
      body: body.value.trim(),
      tags: tags.value,
      budget:
        budgetKind.value === 'open'
          ? { kind: 'open' }
          : { kind: 'fixed', amount: Number(budgetAmount.value) },
      desiredDeliveryDays: Number(deliveryDays.value) || undefined,
      location: location.value || undefined,
      seweeName: auth.user?.name ?? 'You',
    });
    ui.toast('Sew post is live — fashioners can now bid.', 'success');
    await router.replace(`/sewee/posts/${post.id}`);
  } finally {
    submitting.value = false;
  }
}

const budgetLabel = computed(() =>
  budgetKind.value === 'open' ? 'Open — fashioners propose' : formatNaira(Number(budgetAmount.value) || 0),
);
</script>

<template>
  <TopBar title="New sew post" :show-back="false" back-fallback="/sewee/posts">
    <template #action>
      <button class="itta-top-bar-btn bg-warm" aria-label="Back" @click="back">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2.5" stroke-linecap="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
    </template>
  </TopBar>

  <FullScreenStep :current="step" :total="total" :label="`STEP ${step} OF ${total}`">
    <template #title>
      <h1 v-if="step === 1" class="font-display text-2xl text-ink-1 mb-3.5">
        What do you want sewn?
      </h1>
      <h1 v-else-if="step === 2" class="font-display text-2xl text-ink-1 mb-3.5">
        Budget &amp; timeline
      </h1>
      <h1 v-else class="font-display text-2xl text-ink-1 mb-3.5">Review &amp; post</h1>
    </template>

    <!-- Step 1 -->
    <div v-if="step === 1" class="grid gap-4">
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">
          Describe it (at least 20 characters)
        </span>
        <textarea
          v-model="body"
          rows="5"
          placeholder="e.g. Modern agbada with embroidery for a wedding in 3 weeks. I have aso-oke fabric ready."
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
        />
        <span class="text-[11px] text-ink-3 mt-1 block">{{ body.length }} chars</span>
      </label>
      <div>
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Tags ({{ tags.length }}/6)</span>
        <div class="bg-white border-[1.5px] border-line rounded-btn px-3 py-2 flex flex-wrap gap-1.5 focus-within:border-gold transition-colors">
          <span
            v-for="t in tags"
            :key="t"
            class="text-[11px] font-semibold bg-navy-1 text-white px-2.5 py-1 rounded-md flex items-center gap-1"
          >
            {{ t }}
            <button type="button" class="opacity-70 hover:opacity-100" @click="removeTag(t)">×</button>
          </span>
          <input
            v-model="tagInput"
            type="text"
            :placeholder="tags.length ? 'Add tag…' : 'Type and press Enter'"
            class="flex-1 min-w-[100px] py-1.5 text-sm bg-transparent focus:outline-none"
            @keydown="onTagKey"
          />
        </div>
        <div class="flex flex-wrap gap-1.5 mt-2.5">
          <button
            v-for="t in popularTags"
            :key="t"
            type="button"
            :disabled="tags.includes(t) || tags.length >= 6"
            class="text-[11px] font-semibold border border-line bg-white px-2.5 py-1 rounded-md hover:border-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            @click="addTag(t)"
          >
            + {{ t }}
          </button>
        </div>
      </div>
    </div>

    <!-- Step 2 -->
    <div v-if="step === 2" class="grid gap-4">
      <div>
        <div class="text-xs font-bold text-ink-2 mb-2">Budget</div>
        <div class="flex gap-2.5 mb-3">
          <button
            type="button"
            :class="[
              'flex-1 py-3 rounded-btn text-sm font-bold border-[1.5px] transition-colors',
              budgetKind === 'fixed'
                ? 'bg-navy-1 text-white border-navy-1'
                : 'bg-white text-ink-2 border-line',
            ]"
            @click="budgetKind = 'fixed'"
          >
            Set a budget
          </button>
          <button
            type="button"
            :class="[
              'flex-1 py-3 rounded-btn text-sm font-bold border-[1.5px] transition-colors',
              budgetKind === 'open'
                ? 'bg-navy-1 text-white border-navy-1'
                : 'bg-white text-ink-2 border-line',
            ]"
            @click="budgetKind = 'open'"
          >
            Open / quote me
          </button>
        </div>
        <AppInput
          v-if="budgetKind === 'fixed'"
          v-model="budgetAmount"
          type="text"
          inputmode="numeric"
          label="Amount (NGN)"
          placeholder="40000"
        />
      </div>
      <AppInput
        v-model="deliveryDays"
        type="text"
        inputmode="numeric"
        label="Delivery in (days)"
        placeholder="14"
      />
      <AppInput
        v-model="location"
        label="Location (optional)"
        placeholder="e.g. Lagos, Abuja"
      />
    </div>

    <!-- Step 3 review -->
    <div v-if="step === 3" class="grid gap-3">
      <div class="itta-card p-4">
        <div class="text-[10px] font-bold text-gold tracking-wider mb-2">DESCRIPTION</div>
        <div class="text-sm text-ink-1 leading-relaxed">{{ body || '—' }}</div>
      </div>
      <div class="itta-card p-4">
        <div class="text-[10px] font-bold text-gold tracking-wider mb-2">TAGS</div>
        <div v-if="tags.length" class="flex flex-wrap gap-1.5">
          <span
            v-for="t in tags"
            :key="t"
            class="text-[11px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
            >{{ t }}</span
          >
        </div>
        <div v-else class="text-sm text-ink-3">No tags</div>
      </div>
      <div class="itta-card p-4">
        <div class="text-[10px] font-bold text-gold tracking-wider mb-2">BUDGET &amp; TIMELINE</div>
        <div class="text-sm text-ink-1">
          {{ budgetLabel }}<span v-if="deliveryDays"> · in {{ deliveryDays }} days</span>
        </div>
        <div v-if="location" class="text-[11px] text-ink-3 mt-1">{{ location }}</div>
      </div>
      <div class="text-[11px] text-ink-3 px-1">
        Anyone on Itta will see this. Fashioners will bid and you'll pick.
      </div>
    </div>
  </FullScreenStep>

  <!-- Sticky CTA -->
  <div class="fixed left-0 right-0 bottom-0 z-40 px-5 pt-4 pb-7 bg-gradient-to-t from-cream via-cream/95 to-transparent">
    <AppButton v-if="step < total" variant="primary" :disabled="!canAdvance()" @click="next">
      Continue
    </AppButton>
    <AppButton v-else variant="gold" :loading="submitting" @click="submit">
      Post publicly
    </AppButton>
  </div>
</template>

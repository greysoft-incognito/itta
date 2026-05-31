<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { fashionersApi } from '@/services/api/fashioners';
import { useAuthStore } from '@/stores/auth';
import { formatNaira } from '@/utils/format';
import type { Fashioner } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();

const me = ref<Fashioner | null>(null);
const loading = ref(true);
const dirty = ref(false);

const bio = ref('');
const location = ref('');
const startingPrice = ref('');
const specialismsInput = ref('');

onMounted(async () => {
  loading.value = true;
  me.value = await fashionersApi.detail('fash-001'); // mock: pretend that's us
  if (me.value) {
    bio.value = me.value.bio ?? '';
    location.value = me.value.location ?? '';
    startingPrice.value = String(me.value.startingPrice);
    specialismsInput.value = me.value.specialisms.join(', ');
  }
  loading.value = false;
});

function markDirty() {
  dirty.value = true;
}
function save() {
  // Mock-only save
  if (!me.value) return;
  me.value.bio = bio.value;
  me.value.location = location.value;
  me.value.startingPrice = Number(startingPrice.value) || me.value.startingPrice;
  me.value.specialisms = specialismsInput.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  dirty.value = false;
}

async function logout() {
  await auth.logout();
  await router.replace('/auth/login');
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="me">
    <!-- Hero -->
    <section class="relative px-5 pt-12 pb-6 overflow-hidden text-white" style="background: linear-gradient(160deg,#0D1B2A,#1B2D45)">
      <HeroDecor />
      <div class="relative z-10 flex items-center justify-between mb-4">
        <BackButton fallback="/fashioner" tone="dark" />
        <h1 class="text-base font-bold">Profile</h1>
        <button
          type="button"
          class="text-xs font-bold text-gold disabled:opacity-40 disabled:cursor-not-allowed"
          :disabled="!dirty"
          @click="save"
        >
          Save
        </button>
      </div>
      <div class="relative z-10 flex items-center gap-3">
        <AppAvatar :name="me.name" size="xl" tone="gold" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="font-display text-xl truncate">{{ me.name }}</span>
            <span
              v-if="me.proSubscriber"
              class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider"
              >PRO</span
            >
          </div>
          <div class="text-xs text-white/60 mt-0.5">{{ me.fashionId }}</div>
        </div>
      </div>

      <div class="relative z-10 grid grid-cols-5 mt-5 bg-white/[0.07] rounded-2xl p-3">
        <div class="text-center">
          <div class="text-base font-extrabold font-display">{{ me.followerCount ?? 0 }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWERS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ me.reviewCount }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">REVIEWS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ me.rating.toFixed(1) }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">RATING</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ me.completedJobs }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">JOBS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ me.avgTurnaroundDays }}d</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">AVG</div>
        </div>
      </div>
    </section>

    <!-- Editable fields -->
    <section class="px-5 py-5 grid gap-4">
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Bio</span>
        <textarea
          v-model="bio"
          rows="3"
          placeholder="Tell Sewees what you do best"
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
          @input="markDirty"
        />
      </label>
      <AppInput v-model="location" label="Location" placeholder="e.g. Lekki, Lagos" @update:model-value="markDirty" />
      <AppInput v-model="specialismsInput" label="Specialisms (comma-separated)" placeholder="Agbada, Kaftan, Aso-Oke" @update:model-value="markDirty" />
      <AppInput
        v-model="startingPrice"
        type="text"
        inputmode="numeric"
        label="Starting price (NGN)"
        :placeholder="String(me.startingPrice)"
        :hint="`Sewees see ‘${formatNaira(Number(startingPrice) || me.startingPrice, { compact: true })}+’ on your cards`"
        @update:model-value="markDirty"
      />
    </section>

    <!-- Itta Pro upsell -->
    <section v-if="!me.proSubscriber" class="px-5 mb-4">
      <div class="bg-navy-1 text-white rounded-card p-4 relative overflow-hidden">
        <div class="absolute -top-6 -right-6 w-24 h-24 rounded-full" style="background:rgba(201,168,76,0.15)" />
        <div class="relative z-10">
          <div class="text-[10px] font-extrabold tracking-wider text-gold">⚡ ITTA PRO</div>
          <h2 class="font-display text-lg font-bold mt-1">Get the PRO badge</h2>
          <p class="text-[12px] text-white/70 leading-relaxed mt-1.5">
            Boosted search, premium catalogs, analytics dashboard, and unlimited bids.
          </p>
          <button type="button" class="mt-3 text-xs font-bold bg-gold text-navy-1 px-4 py-2.5 rounded-lg">
            Upgrade to PRO
          </button>
        </div>
      </div>
    </section>

    <!-- Logout -->
    <section class="px-5 pb-8">
      <button
        type="button"
        class="w-full text-left px-4 py-3.5 rounded-card bg-white border border-line text-coral text-sm font-bold hover:border-coral transition-colors"
        @click="logout"
      >
        Log out
      </button>
    </section>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Profile not found.</main>
</template>

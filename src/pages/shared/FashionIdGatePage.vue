<script setup lang="ts">
// Universal Fashion-ID deep link: /id/ITT-D-4829 resolves the code and
// redirects to the resource. This is the URL ShareDropdown hands out -
// it survives internal route refactors because it's keyed to the ID
// system, not to today's page paths. Unknown/unresolvable codes land on
// a plain-language state with a path back to search.
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { resolveFashionIdTarget } from '@/services/api/fashion-id';
import { isFashionId, parseFashionId } from '@/utils/fashion-id';

const route = useRoute();
const router = useRouter();

const state = ref<'resolving' | 'notfound' | 'invalid'>('resolving');
const canonical = ref('');

onMounted(async () => {
  const raw = String(route.params.fashionId ?? '');
  if (!isFashionId(raw)) {
    canonical.value = raw;
    state.value = 'invalid';
    return;
  }
  const parsed = parseFashionId(raw)!;
  canonical.value = parsed.id;
  const target = await resolveFashionIdTarget(parsed.id);
  if (target) {
    void router.replace(target);
    return;
  }
  state.value = 'notfound';
});

function searchIt() {
  void router.replace(`/search?q=${encodeURIComponent(canonical.value)}`);
}
</script>

<template>
  <header class="px-5 py-3 flex items-center bg-white">
    <BackButton fallback="/client" />
  </header>

  <main class="min-h-[60vh] grid place-items-center px-6 text-center">
    <div v-if="state === 'resolving'" class="flex flex-col items-center gap-3">
      <div class="w-7 h-7 rounded-full border-2 border-cui-line border-t-cui-accent animate-spin" />
      <p class="text-sm text-cui-mute">
        Looking up <span class="font-bold tabular-nums text-cui-ink">{{ canonical }}</span
        >…
      </p>
    </div>

    <div v-else class="max-w-sm">
      <h1 class="text-lg font-bold text-cui-ink">
        {{ state === 'invalid' ? "That's not a Fashion ID" : 'Nothing matches this ID' }}
      </h1>
      <p class="text-sm text-cui-body mt-2 leading-relaxed">
        <template v-if="state === 'invalid'">
          Fashion ID links look like
          <span class="font-bold tabular-nums">itta.ng/id/ITT-D-4829</span>. Double-check the link
          you were sent.
        </template>
        <template v-else>
          <span class="font-bold tabular-nums text-cui-ink">{{ canonical }}</span> doesn't match
          anything on Itta right now, it may have been removed, or the code was mistyped.
        </template>
      </p>
      <AppButton variant="primary" class="mt-5" @click="searchIt">Search Itta instead</AppButton>
    </div>
  </main>
</template>

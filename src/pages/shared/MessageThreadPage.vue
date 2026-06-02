<script setup lang="ts">
// Shared chat thread page. Used for two contexts:
//   - Order chat:  /sewee/orders/:id/messages  · /fashioner/jobs/:id/messages
//   - Bid chat (pre-acceptance, opened on shortlist):
//       /sewee/bids/:bidId/messages · /fashioner/bids/:bidId/messages
// The route name discriminates; the underlying mockMessageThreads is keyed by string
// thread-id (order ids prefix `ord-…`, bid ids prefix `bid-…`).
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { messagesApi } from '@/services/api/messages';
import { ordersApi } from '@/services/api/orders';
import { findBid, findSewPost, findFashioner } from '@/data/mock';
import { useAuthStore } from '@/stores/auth';
import { formatTimeAgo } from '@/utils/format';
import type { Message } from '@/types/domain';

const route = useRoute();
const auth = useAuthStore();

const isBidContext = computed(() =>
  route.name === 'sewee.bid.messages' || route.name === 'fashioner.bid.messages',
);

const threadId = computed(() => route.params.id as string);

const messages = ref<Message[]>([]);
const loading = ref(true);
const draft = ref('');
const photos = ref<string[]>([]);
const showPhotos = ref(false);
const scrollEl = ref<HTMLElement | null>(null);

const headerName = ref('');
const headerSub = ref('');
const backFallback = ref('/');

const myRole = computed(() => auth.role ?? 'sewee');

async function scrollToBottom() {
  await nextTick();
  scrollEl.value?.scrollTo({ top: scrollEl.value.scrollHeight, behavior: 'smooth' });
}

async function loadContext() {
  if (isBidContext.value) {
    const bid = findBid(threadId.value);
    const post = bid ? findSewPost(bid.postId) : undefined;
    const fashioner = bid ? findFashioner(bid.fashionerId) : undefined;
    if (myRole.value === 'fashioner') {
      headerName.value = post?.seweeName ?? 'Sewee';
      headerSub.value = post ? `Re: ${post.body.split(/[.!?,]/)[0]?.trim().slice(0, 40) ?? 'sew post'}` : '';
      backFallback.value = post ? `/fashioner/sew-posts/${post.id}` : '/fashioner/sew-posts';
    } else {
      headerName.value = fashioner?.name ?? bid?.fashionerName ?? 'Fashioner';
      headerSub.value = post ? `Shortlisted on "${post.body.split(/[.!?,]/)[0]?.trim().slice(0, 30)}"` : '';
      backFallback.value = '/sewee/shortlist';
    }
  } else {
    const order = await ordersApi.detail(threadId.value);
    headerName.value = myRole.value === 'fashioner' ? 'Customer' : order?.fashionerName ?? 'Fashioner';
    headerSub.value = order?.title ?? '';
    backFallback.value =
      myRole.value === 'fashioner' ? `/fashioner/jobs/${threadId.value}` : `/sewee/orders/${threadId.value}`;
  }
}

onMounted(async () => {
  loading.value = true;
  await loadContext();
  messages.value = await messagesApi.thread(threadId.value);
  loading.value = false;
  await scrollToBottom();
});

watch(messages, scrollToBottom, { deep: true });

async function send() {
  const text = draft.value.trim();
  if (!text && !photos.value.length) return;
  const optimistic: Message = {
    id: `tmp-${Date.now()}`,
    threadId: threadId.value,
    fromRole: myRole.value,
    body: text,
    photoUrls: photos.value.length ? [...photos.value] : undefined,
    createdAt: new Date().toISOString(),
    status: 'sending',
  };
  messages.value = [...messages.value, optimistic];
  draft.value = '';
  const sentPhotos = photos.value.length ? [...photos.value] : undefined;
  photos.value = [];
  showPhotos.value = false;

  const real = await messagesApi.send(threadId.value, myRole.value, text, sentPhotos);
  messages.value = messages.value.map((m) => (m.id === optimistic.id ? real : m));
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    void send();
  }
}
</script>

<template>
  <div class="flex flex-col h-screen bg-white">
    <!-- Header -->
    <header
      class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pb-3 flex items-center gap-3"
      style="padding-top: max(0.875rem, env(safe-area-inset-top))"
    >
      <BackButton :fallback="backFallback" />
      <AppAvatar :name="headerName" size="sm" tone="navy" />
      <div class="min-w-0 flex-1">
        <div class="text-sm font-bold text-ink-1 truncate">{{ headerName }}</div>
        <div class="text-[11px] text-ink-3 truncate">
          {{ isBidContext ? headerSub || 'Pre-acceptance chat' : headerSub }}
        </div>
      </div>
      <span
        v-if="isBidContext"
        class="text-[9px] font-extrabold bg-gold-light text-gold-dark px-2 py-0.5 rounded-md tracking-wider"
      >
        SHORTLIST
      </span>
    </header>

    <!-- Messages -->
    <div ref="scrollEl" class="flex-1 overflow-y-auto px-4 py-4 space-y-3">
      <div v-if="loading" class="text-center text-ink-3 text-sm py-8">Loading…</div>
      <template v-else>
        <div v-if="!messages.length" class="text-center text-ink-3 text-sm py-10">
          {{ isBidContext ? 'Start the conversation before you decide.' : 'No messages yet.' }}
        </div>
        <div
          v-for="m in messages"
          :key="m.id"
          :class="['flex', m.fromRole === myRole ? 'justify-end' : 'justify-start']"
        >
          <div
            :class="[
              'max-w-[78%] rounded-2xl px-3.5 py-2.5',
              m.fromRole === myRole
                ? 'bg-navy-1 text-white rounded-br-sm'
                : 'bg-white border border-line text-ink-1 rounded-bl-sm',
            ]"
          >
            <div v-if="m.photoUrls?.length" class="flex gap-1.5 mb-1.5">
              <img
                v-for="(p, pi) in m.photoUrls"
                :key="pi"
                :src="p"
                alt=""
                class="w-20 h-20 rounded-lg object-cover"
              />
            </div>
            <p v-if="m.body" class="text-sm leading-relaxed whitespace-pre-wrap">{{ m.body }}</p>
            <div
              :class="['text-[10px] mt-1', m.fromRole === myRole ? 'text-white/50' : 'text-ink-3']"
            >
              {{ formatTimeAgo(m.createdAt) }}
              <span v-if="m.status === 'sending'"> · sending…</span>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Composer -->
    <div class="border-t border-line bg-white px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
      <div v-if="showPhotos" class="mb-3">
        <PhotoUploader v-model="photos" :max="3" />
      </div>
      <div class="flex items-end gap-2">
        <button
          type="button"
          class="w-10 h-10 rounded-full bg-warm grid place-items-center flex-shrink-0"
          aria-label="Attach photo"
          @click="showPhotos = !showPhotos"
        >
          <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </button>
        <textarea
          v-model="draft"
          rows="1"
          placeholder="Message…"
          class="flex-1 resize-none bg-warm rounded-2xl px-4 py-2.5 text-sm text-ink-1 placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-gold/30 max-h-28"
          @keydown="onKeydown"
        />
        <button
          type="button"
          class="w-10 h-10 rounded-full bg-navy-1 grid place-items-center flex-shrink-0 disabled:opacity-40"
          :disabled="!draft.trim() && !photos.length"
          aria-label="Send"
          @click="send"
        >
          <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-white fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 2L11 13" />
            <path d="M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

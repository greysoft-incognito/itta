<script setup lang="ts">
// Read-only detail for a queued / approved / rejected submission. Lets the
// curator see what they sent + the moderator's verdict; pending entries
// can be withdrawn.
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { invalidateCache } from 'alova';
import { alova, useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import ImageViewer from '@/components/ui/ImageViewer.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import { curatorApi, CURATOR_STATS_CACHE, CURATOR_SUBMISSIONS_CACHE } from '@/services/api/curator';
import { useUiStore } from '@/stores/ui';
import { formatTimeAgo } from '@/utils/format';
import type { CuratorSubmission } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const id = computed(() => route.params.id as string);

const { data: submission, loading } = useRequest(() => curatorApi.submissionDetail(id.value), {
  immediate: true,
});

const viewerOpen = ref(false);
const viewerStart = ref(0);

function openViewer(i: number) {
  viewerStart.value = i;
  viewerOpen.value = true;
}

const withdrawing = ref(false);
const showRemoveConfirm = ref(false);

/** Rejected submissions are removed, not "withdrawn" — nothing is pending. */
const isRejected = computed(() => submission.value?.status === 'rejected');
const isPending = computed(() => submission.value?.status === 'pending');

async function withdraw() {
  if (withdrawing.value || !submission.value) return;
  showRemoveConfirm.value = false;
  withdrawing.value = true;
  try {
    await curatorApi.deleteSubmission(submission.value.id);
    // Refresh the queue + stats (every cached tab variant, matched by name) so
    // the library/home reflect the withdrawal on arrival.
    await invalidateCache([
      ...alova.snapshots.match(CURATOR_SUBMISSIONS_CACHE),
      ...alova.snapshots.match(CURATOR_STATS_CACHE),
    ]);
    ui.toast('Submission withdrawn', 'success');
    void router.replace('/curator/library');
  } catch (err) {
    toastUserError(ui, err, 'Could not withdraw');
  } finally {
    withdrawing.value = false;
  }
}

function statusTone(s: CuratorSubmission['status']): string {
  if (s === 'approved') return 'bg-teal-light text-teal';
  if (s === 'rejected') return 'bg-coral-light text-coral';
  return 'bg-gold-light text-gold-dark';
}
</script>

<template>
  <TopBar title="Submission" back-fallback="/curator/library" />

  <DetailPageSkeleton v-if="loading && !submission" />

  <template v-else-if="submission">
    <!-- Image strip -->
    <section v-if="submission.images.length" class="px-5 py-4 bg-warm/40 border-b border-line/50">
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="(src, i) in submission.images"
          :key="i"
          type="button"
          class="aspect-[3/4] rounded-lg overflow-hidden bg-warm cursor-zoom-in"
          aria-label="Open photo"
          @click="openViewer(i)"
        >
          <img
            :src="src"
            :alt="submission.title"
            loading="lazy"
            class="w-full h-full object-cover"
          />
        </button>
      </div>
    </section>

    <!-- Header strip -->
    <section class="px-5 py-4 border-b border-line/50 bg-white">
      <div class="flex items-start gap-3">
        <div class="flex-1 min-w-0">
          <h1 class="font-display text-xl font-bold text-ink-1 leading-tight">
            {{ submission.title }}
          </h1>
          <p class="text-[12px] text-ink-2 mt-1">
            {{ submission.designerName }} · {{ submission.category }}
            <span v-if="submission.subCategory"> · {{ submission.subCategory }}</span>
          </p>
          <p class="text-[10px] text-ink-3 mt-1">
            Submitted {{ formatTimeAgo(submission.createdAt) }}
          </p>
        </div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-1 rounded-md tracking-wider',
            statusTone(submission.status),
          ]"
        >
          {{ submission.status.toUpperCase() }}
        </span>
      </div>
    </section>

    <!-- Notes -->
    <section v-if="submission.notes" class="px-5 py-3 bg-white border-b border-line/50">
      <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-1">NOTES</div>
      <p class="text-[12px] text-ink-2 leading-relaxed">{{ submission.notes }}</p>
    </section>

    <!-- Rejection reason -->
    <section
      v-if="submission.status === 'rejected' && submission.rejectionReason"
      class="px-5 py-3 bg-coral-light/30 border-b border-coral-light"
    >
      <div class="text-[10px] font-bold text-coral tracking-wider mb-1">MODERATOR FEEDBACK</div>
      <p class="text-[12px] text-ink-2 leading-relaxed">{{ submission.rejectionReason }}</p>
    </section>

    <!-- Actions.
         PENDING: edit or withdraw until the moderator picks it up.
         REJECTED: this used to render NOTHING — the moderator's feedback sat
         there with no way to act on it, so the only way to respond was to
         build a fresh submission and re-upload every image. Editing a
         rejected one IS the resubmission (BACKEND_TODO §8.ae asks that a
         PATCH return it to `pending`). -->
    <section v-if="isPending || isRejected" class="px-5 py-4 grid gap-2 bg-white">
      <RouterLink
        :to="`/curator/library/${submission.id}/edit`"
        class="w-full text-center py-2.5 rounded-btn bg-gold text-navy-1 font-bold text-sm hover:bg-gold/90 transition-colors"
      >
        {{ isRejected ? 'Edit and resubmit' : 'Edit submission' }}
      </RouterLink>
      <AppButton
        variant="ghost"
        class="w-full text-coral"
        :loading="withdrawing"
        @click="showRemoveConfirm = true"
      >
        {{ isRejected ? 'Remove from library' : 'Withdraw submission' }}
      </AppButton>
    </section>

    <ConfirmSheet
      v-model="showRemoveConfirm"
      :title="isRejected ? 'Remove this submission?' : 'Withdraw this submission?'"
      :body="
        isRejected
          ? 'It will be deleted from your library. If you want to act on the feedback, use Edit and resubmit instead.'
          : 'It will be taken out of the moderation queue. You can submit it again later.'
      "
      :confirm-label="isRejected ? 'Remove' : 'Withdraw'"
      variant="danger"
      :loading="withdrawing"
      @confirm="withdraw"
      @cancel="showRemoveConfirm = false"
    />

    <ImageViewer
      v-model="viewerOpen"
      :images="submission.images"
      :initial-index="viewerStart"
      :alt="submission.title"
    />
  </template>
</template>

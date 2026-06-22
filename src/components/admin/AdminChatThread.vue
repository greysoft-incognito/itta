<script setup lang="ts">
// A chat-style message thread: avatars, left/right bubbles, names + timestamps.
// Outgoing (admin/support) messages align right; incoming align left.
import AdminAvatar from '@/components/admin/AdminAvatar.vue';

export interface ChatMessage {
  id: string;
  name: string;
  body: string;
  at: string | null;
  mine: boolean;
  note?: string | null;
}

defineProps<{ messages: ChatMessage[]; emptyText?: string }>();

function time(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}
</script>

<template>
  <div class="grid gap-4">
    <div
      v-for="m in messages"
      :key="m.id"
      class="flex items-end gap-2.5"
      :class="m.mine ? 'flex-row-reverse' : ''"
    >
      <AdminAvatar :name="m.name" :size="30" class="mb-5 shrink-0" />
      <div class="max-w-[72%] min-w-0">
        <div class="flex items-center gap-2 mb-1" :class="m.mine ? 'flex-row-reverse' : ''">
          <span class="text-xs font-bold text-ink-1 truncate">{{ m.name }}</span>
          <span class="text-[10px] text-ink-3 shrink-0">{{ time(m.at) }}</span>
        </div>
        <div
          class="inline-block rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line break-words shadow-sm"
          :class="
            m.mine
              ? 'bg-navy-1 text-white rounded-br-md'
              : 'bg-white border border-line text-ink-2 rounded-bl-md'
          "
        >
          {{ m.body }}
        </div>
        <div
          v-if="m.note"
          class="text-[10px] font-semibold text-gold-dark mt-1"
          :class="m.mine ? 'text-right' : ''"
        >
          <i class="ri-arrow-right-line" /> {{ m.note }}
        </div>
      </div>
    </div>

    <div v-if="!messages.length" class="text-sm text-ink-3 text-center py-8">
      <i class="ri-chat-3-line text-2xl block mb-1 opacity-50" />
      {{ emptyText || 'No messages yet.' }}
    </div>
  </div>
</template>

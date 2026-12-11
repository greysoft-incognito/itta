<script setup lang="ts">
// Create or edit a role: its key (fixed once created), description and the
// permissions it bundles. Deleting is offered for existing roles.
import { computed, ref, watch } from 'vue';
import { adminApi, type AdminPermission, type AdminRole } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import AdminModal from '@/components/admin/AdminModal.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';

interface Props {
  modelValue: boolean;
  role: AdminRole | null;
  permissions: AdminPermission[];
}

const props = defineProps<Props>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean]; saved: [] }>();

const key = ref('');
const description = ref('');
const selected = ref<Set<string>>(new Set());
const confirmDelete = ref(false);

const editing = computed(() => props.role !== null);
const holders = computed(() => {
  const count = props.role?.userCount ?? 0;

  return count === 1 ? '1 user holds this role' : `${count} users hold this role`;
});
const keyValid = computed(() => /^[a-z0-9][a-z0-9._-]{0,59}$/.test(key.value));

watch(
  () => props.modelValue,
  (open) => {
    if (!open) {
      return;
    }

    key.value = props.role?.key ?? '';
    description.value = props.role?.description ?? '';
    selected.value = new Set(props.role?.permissions ?? []);
  },
  { immediate: true },
);

function toggle(permission: string): void {
  const next = new Set(selected.value);

  if (next.has(permission)) {
    next.delete(permission);
  } else {
    next.add(permission);
  }

  selected.value = next;
}

function close(): void {
  emit('update:modelValue', false);
}

function done(): void {
  close();
  emit('saved');
}

const { run: create, loading: creating } = useAdminAction(
  (body: { key: string; description?: string; permissions: string[] }) => adminApi.createRole(body),
  'Role created',
  done,
);

const { run: update, loading: updating } = useAdminAction(
  (roleKey: string, body: { description: string; permissions: string[] }) =>
    adminApi.updateRole(roleKey, body),
  'Role updated',
  done,
);

const { run: remove } = useAdminAction(
  (roleKey: string) => adminApi.deleteRole(roleKey),
  'Role deleted',
  done,
);

const saving = computed(() => creating.value || updating.value);

function save(): void {
  const permissions = [...selected.value];
  const text = description.value.trim();

  if (props.role) {
    update(props.role.key, { description: text, permissions });
    return;
  }

  if (!keyValid.value) {
    return;
  }

  create({ key: key.value, description: text || undefined, permissions });
}

function doDelete(): void {
  confirmDelete.value = false;

  if (props.role) {
    remove(props.role.key);
  }
}
</script>

<template>
  <AdminModal
    :model-value="modelValue"
    :title="editing ? `Edit ${role?.key}` : 'New role'"
    :sub="editing ? holders : undefined"
    @update:model-value="close"
  >
    <form class="grid gap-4" @submit.prevent="save">
      <label v-if="!editing" class="grid gap-1 text-sm">
        <span class="text-[11px] uppercase tracking-wider text-ink-3">Key</span>
        <input
          v-model.trim="key"
          placeholder="e.g. content-curator"
          class="px-3 py-2 font-mono bg-white border border-line rounded-btn"
        />
        <span v-if="key && !keyValid" class="text-xs text-coral">
          Use lowercase letters, numbers, dots, dashes or underscores.
        </span>
      </label>

      <label class="grid gap-1 text-sm">
        <span class="text-[11px] uppercase tracking-wider text-ink-3">Description</span>
        <input
          v-model="description"
          maxlength="200"
          placeholder="What this role is for"
          class="px-3 py-2 bg-white border border-line rounded-btn"
        />
      </label>

      <div>
        <div class="text-[11px] uppercase tracking-wider text-ink-3 mb-1">
          Permissions ({{ selected.size }})
        </div>
        <div class="overflow-y-auto border divide-y max-h-72 border-line rounded-btn divide-line">
          <label
            v-for="p in permissions"
            :key="p.key"
            class="flex items-start gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-warm/40"
          >
            <input
              type="checkbox"
              class="mt-0.5"
              :checked="selected.has(p.key)"
              @change="toggle(p.key)"
            />
            <span>
              <span class="block font-mono text-ink-1">{{ p.key }}</span>
              <span class="block text-xs text-ink-3">{{ p.description }}</span>
            </span>
          </label>
        </div>
      </div>

      <div class="flex items-center justify-between gap-2">
        <button
          v-if="editing"
          type="button"
          class="text-xs font-bold text-coral"
          @click="confirmDelete = true"
        >
          Delete role
        </button>
        <span v-else />
        <div class="flex gap-2">
          <button type="button" class="px-4 py-2 text-sm text-ink-2" @click="close">Cancel</button>
          <button
            type="submit"
            :disabled="saving || (!editing && !keyValid)"
            class="px-4 py-2 text-sm font-bold text-white bg-navy-1 rounded-btn disabled:opacity-50"
          >
            {{ editing ? 'Save' : 'Create role' }}
          </button>
        </div>
      </div>
    </form>
  </AdminModal>

  <ConfirmSheet
    :model-value="confirmDelete"
    title="Delete this role?"
    :body="`Everyone holding ${role?.key ?? ''} loses the permissions it grants, immediately.`"
    confirm-label="Delete"
    variant="danger"
    @update:model-value="confirmDelete = false"
    @confirm="doDelete"
    @cancel="confirmDelete = false"
  />
</template>

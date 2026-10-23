<template>
  <q-dialog v-model="renameNoteDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6"> Rename Note </q-card-section>

      <q-card-section>
        <!-- 255 is not invented here: the rename writes note.title, varchar(255), and P5.8 commit 4 put
             @Size(max = 255) on the rename body too, so the input refuses the character before a request can fail. -->
        <q-input v-model="renameInput" label="New Title" filled maxlength="255" />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Cancel" @click="cancelNoteRename" />

        <q-btn dense size="md" flat color="primary" label="Confirm" @click="confirmNoteRename" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, computed, ref, watch } from 'vue';

export default defineComponent({
  name: 'RenameNoteDialog',

  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },

    title: {
      type: String,
      default: '',
    },
  },

  emits: {
    'update:modelValue': (_value: boolean) => true,
    confirm: (_title: string) => true,
  },

  setup(props, { emit }) {
    /**
     * q-dialog needs a writable v-model.
     * Using computed getter/setter is the recommended pattern.
     */
    const renameNoteDialogVisible = computed<boolean>({
      get: () => props.modelValue,
      set: (value: boolean) => {
        emit('update:modelValue', value);
      },
    });

    /**
     * Local editing buffer.
     * User can type without mutating parent state.
     */
    const renameInput = ref<string>('');

    /**
     * When dialog opens, preload current title.
     */
    watch(
      () => props.modelValue,
      (visible: boolean) => {
        if (visible) {
          renameInput.value = props.title ?? '';
        }
      },
    );

    const cancelNoteRename = (): void => {
      emit('update:modelValue', false);
    };

    const confirmNoteRename = (): void => {
      emit('confirm', renameInput.value);
      emit('update:modelValue', false);
    };

    return {
      renameNoteDialogVisible,
      renameInput,
      cancelNoteRename,
      confirmNoteRename,
    };
  },
});
</script>

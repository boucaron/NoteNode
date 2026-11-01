<template>
  <q-dialog v-model="newNodeDialogVisible">
    <q-card style="width: 400px; max-width: 90vw">
      <q-card-section class="text-h6"> New Node </q-card-section>

      <q-card-section>
        <!-- 255 is not invented here: notenode.name is varchar(255) and P5.8 commit 4 put @Size(max = 255) on the
             node request DTO, so the input refuses the character instead of letting a request be refused. -->
        <q-input v-model="newNodeInput" label="Title" filled maxlength="255" />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn dense size="md" flat label="Cancel" @click="cancelNewNode" />

        <q-btn dense size="md" flat color="primary" label="Confirm" @click="confirmNewNode" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { defineComponent, toRef, ref, watch } from 'vue';

export default defineComponent({
  name: 'NewNodeDialog',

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

  emits: ['update:modelValue', 'confirm', 'cancel'],

  setup(props, { emit }) {
    const newNodeDialogVisible = toRef(props, 'modelValue');

    const newNodeInput = ref('');

    watch(
      () => props.modelValue,
      (visible) => {
        if (visible) {
          newNodeInput.value = props.title ?? '';
        }
      },
    );

    const cancelNewNode = () => {
      emit('update:modelValue', false);
      emit('cancel');
    };

    const confirmNewNode = () => {
      emit('confirm', newNodeInput.value);
      emit('update:modelValue', false);
    };

    return {
      newNodeDialogVisible,
      newNodeInput,
      cancelNewNode,
      confirmNewNode,
    };
  },
});
</script>

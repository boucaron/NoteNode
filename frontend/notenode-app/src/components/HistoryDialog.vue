<template>
    <!-- HISTORY -->
    <q-dialog v-model="historyDialogVisible">
      <q-card style="width: 90vw; max-width: 95vw;">
        <q-card-section class="text-h6">History</q-card-section>

        <div class="row">
          <div class="col-3">
            <q-table
              dense
              flat
              :rows="historyEntries"
               :columns="noteHistoryColumns"
              row-key="id"
              selection="single"
              v-model:selected="selectedHistoryEntry"
              @row-click="onRowHistorySelect"
            >
              <template v-slot:body-cell-createDate="props">
                {{ formatShortDate(props.row.createDate) }}
              </template>
            </q-table>
          </div>

          <div class="col-9">
            <q-card flat bordered class="full-width q-pa-sm">
              <div id="vditorHistory"></div>
            </q-card>
          </div>
        </div>

        <q-card-actions align="right">
          <q-btn dense size="sm" flat label="Close" @click="closeDialogHistory" />
        </q-card-actions>
      </q-card>
    </q-dialog>



    <!-- NETWORK ERROR -->
    <NetworkErrorDialog
      v-model="networkErrorDialogVisible"
      :message="networkErrorDialogMessage"
    />
</template>



  <script lang="ts">
     import { defineComponent, ref, onMounted, onUnmounted, computed, toRef, PropType, watch } from 'vue'
    import {
        useQuasar
    } from 'quasar'
    /* 📌 Markdown Editor (Vditor still works standalone) */
    import Vditor from 'vditor'
    import 'vditor/dist/index.css'

    /* 📌 Networking */
    import axios from 'axios'
    import { Notify } from 'quasar'

    import { NoteHistory } from '../models/NodeHistory'

    import NetworkErrorDialog from '../components/NetworkErrorDialog.vue';
    import { Note } from '../models/Note'

    export default defineComponent({
    
    name: 'HistoryDialog',
    components: {
        NetworkErrorDialog
    },


    props: {
         modelValue: {
            type: Boolean,
            required: true
        },
        selectedNote: {
            type: Array as PropType<Note[]>,
            required: true
        },
        isDark: { type: Boolean, required: true }
    },
    emits: ['update:modelValue']
    ,
    setup(props, { emit }) {
        const $q = useQuasar();

        const historyDialogVisible = toRef(props, 'modelValue');
        const selectedNote = toRef(props, 'selectedNote');
        const vditorHistoryContent = ref('');
        const vditorHistoryInstance = ref<Vditor | null>(null); // Ref to store Vditor history instance
        const isDark = toRef(props, 'isDark');

        // History table
        const noteHistoryColumns = ref([          
          {
            name: 'createDate',
            label: 'Created At',
            field: (row: NoteHistory) => row.createDate,
            align: 'left',
            sortable: true
          }
        ]);

        const getVDitorHistoryContent = () => {
            console.log('getVDitorHistoryContent called + ' + vditorHistoryInstance.value?.getValue());
            vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? 'No value';
        }

        const setVDitorHistoryContent = () => {
            console.log('setVDitorHistoryContent called + ');
            vditorHistoryInstance.value?.setValue('# Empty');
        }

        const selectedHistoryEntry = ref<NoteHistory[]>([]);// Object to store selected note history key
        const historyEntries = ref<NoteHistory[]>([]);

        const formatShortDate = (createDate: Date) => {      
            const d = new Date(createDate);
            const dShort = d.toISOString().split('T')[0];
            return dShort;  
        };

        const networkErrorDialogVisible = ref(false)
        const networkErrorDialogMessage = ref('')

        // NETWORK ERROR
        const showNetworkErrorDialog = (msg?: string) => {
            if (msg) networkErrorDialogMessage.value = msg
            networkErrorDialogVisible.value = true
        }

          const updateDarkMode = () => {
        if (vditorHistoryInstance.value) {
            vditorHistoryInstance.value.setTheme(isDark.value ? 'dark' : 'classic')
        }
    }
                
        const showHistory = () => {
            console.log('selectedNote = ' + JSON.stringify(selectedNote.value[0]));
            historyEntries.value = [];
                const url = '/api/notesHistory/' +  selectedNote.value[0].id;
                    axios.get(url) 
                    .then(function (response) {
                        // handle success
                        console.log(response);
                        console.log('Success');
                        if ( response !== null && response !== undefined ) {
                        // Update note history data   
                        if ( response.data !== undefined && response.data !== null ) {                
                        historyEntries.value = response.data;

                        // Select the first entry and update the vditor history instance
                        const lastEntry = historyEntries.value.length > 0 ? historyEntries.value[0] : undefined;
                        if ( lastEntry !== undefined) {
                            setTimeout(() => { 
                            if (lastEntry) {
                                console.log('Set content of the history on the last instance');
                                vditorHistoryInstance.value?.setValue(lastEntry.content);     
                                updateDarkMode();               
                            }
                            }, 300);
                        }
                        }
                    }                
                    })
                    .catch(function (error) {
                        // handle error
                        console.error('Error ' + error);
                        networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
                        showNetworkErrorDialog();
                    })
                    .finally(function () {
                        // always executed
                    });

                setTimeout(function() {
                    // Re-initialize VDitor after the dialog is shown          

                    vditorHistoryInstance.value = new Vditor('vditorHistory', {
                    value: '# Loading', // Initial value
                    height: 'auto',
                    lang: 'en_US',
                    theme: 'classic',
                    // toolbar: ['emoji', 'headings', 'bold', 'italic', 'list'],
                    toolbarConfig: {
                    hide: false,
                    pin: true,
                    },
                    toolbar: [
                        "emoji",
                        "headings",
                        "bold",
                        "italic",
                        "strike",
                        "link",
                        "|",
                        "list",
                        "ordered-list",
                        "check",
                        "outdent",
                        "indent",
                        "|",
                        "quote",
                        "line",
                        "code",
                        "inline-code",
                        "insert-before",
                        "insert-after",
                        "|",
                        "upload",
                        "record",
                        "table",
                        "|",
                        "undo",
                        "redo",
                        "|",
                        "fullscreen",
                        "edit-mode",
                        {
                            name: "more",
                            toolbar: [
                                "both",
                                "code-theme",
                                "content-theme",
                                "export",
                                "outline",
                                "preview",
                                "devtools",
                                "info",
                                "help",
                            ],
                        },
                    ],
                    
                    after() {
                    // Update after editor initialization
                    vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? '';
                    updateDarkMode();

                    console.log('After init for VDitor history');         


                    },
                });

                }, 100);
        }

    const onRowHistorySelect = (evt: MouseEvent, row: NoteHistory, index: number) => {
      console.log('onRowHistorySelect row =', row, 'index =', index);


      console.log('onRowHistorySelect = ' + JSON.stringify(row));

      // Update content
      vditorHistoryInstance.value?.setValue(row.content);

    }
    const closeDialogHistory = () => {
      emit('update:modelValue', false)
    }

  


    watch(historyDialogVisible, (visible) => {
        if (visible) {
            showHistory()
        }
    })

    watch(() => props.isDark, (nowDark) => {
        updateDarkMode();
    })
    
  
    return {
        networkErrorDialogVisible,
        networkErrorDialogMessage,
        historyEntries,
        noteHistoryColumns,
        vditorHistoryInstance,
        getVDitorHistoryContent,
        setVDitorHistoryContent,
        vditorHistoryContent,
        formatShortDate, 
        selectedHistoryEntry,
        onRowHistorySelect,
        closeDialogHistory,
        historyDialogVisible,
        selectedNote,
        updateDarkMode,
        isDark
        };
    },
});   

  </script>


<style scoped>
    /* Dark mode customization for Vditor with your new trick */
    .vditor--dark {
    /* --panel-background-color: #d1d1d1; */ /* Light gray background for better contrast */
    --panel-background-color: #2F363D; /* Very dark gray background - same color as editing */
    }
</style>
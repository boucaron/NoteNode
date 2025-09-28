<template>      
  <div class="grid m-0 p-0">
    <Panel class="col-12">
      <!-- Panel Header (optional) -->
      <template #header>
        <!-- Add optional header content here -->
      </template>

      <!-- Menu & Search -->
      <div class="grid m-0">
        <div class="col-12">
          <Menubar :model="modelItems" />
        </div>

        <div class="col-8">
          <div class="p-fluid">
            <AutoComplete
              class="full-width-input"
              v-model="searchQuery"
              :suggestions="filteredSuggestions"
              @complete="onAutocompleteSearch"
              @option-select="onAutocompleteSelect"
              optionLabel="label"
              placeholder="Search notes..."
              :dropdown="true"
              dropdownIcon="pi pi-search"
            >
              <template #option="{ option }">
                <div class="custom-item">
                  <i
                    :class="getIcon(option)"
                    style="font-size: 1rem; margin-right: 0.5rem"
                    :style="{ color: option.loaded ? 'green' : '' }"
                  />
                  <span>{{ option.label }}</span>
                </div>
              </template>
            </AutoComplete>
          </div>
        </div>

        <div class="col-4">
          <!-- Reserved space for extra controls -->
        </div>
      </div>

      <!-- Main Layout with Sidebar and Editor -->
      <div class="grid m-0">
        <!-- Sidebar -->
        
          <div class="col-3" v-show="showSidebar">
            <Accordion  :multiple="true" :activeIndex="[0, 1]">
              <AccordionPanel value="0">
                <AccordionHeader>Tree Node</AccordionHeader>
                <AccordionContent>
                  <Tree
                    :value="treeData"
                    v-model:selectionKeys="selectedKeys"
                    selection-mode="single"
                    @node-select="onNodeSelect"
                    @node-unselect="onNodeUnselect"
                  />
                </AccordionContent>
              </AccordionPanel>

              <AccordionPanel value="1">
                <AccordionHeader>Notes</AccordionHeader>
                <AccordionContent>
                  <ConfirmDialog />
                  <DataTable
                    :value="notesData"
                    @row-click="onRowClick"
                    selectionMode="single"
                    v-model:selection="selectedNote"
                  >
                    <Column field="title" header="Title" />
                    <Column field="createDate" header="Creation Date">
                      <template #body="slotProps">
                        <div v-tooltip="{ value: slotProps.data.createDate }">
                          {{ formatShortDate(slotProps.data.createDate) }}
                        </div>
                      </template>
                    </Column>
                  </DataTable>

                  <div class="p-2">
                    <Button
                      label="History"
                      icon="pi pi-history"
                      class="p-button-sm p-button-outlined p-ml-4"
                      @click="handleHistory"
                      v-tooltip="'History of the Note'"
                    />
                  </div>
                </AccordionContent>
              </AccordionPanel>
            </Accordion>
          </div>
        

        <!-- Editor -->
        <div :class="[
                        {
                          'col-5': showSidebar && showAssistant,
                          'col-9': showSidebar && !showAssistant,
                          'col-7': !showSidebar && showAssistant,
                          'col-12': !showSidebar && !showAssistant,
                        },
                        'relative p-0'
                      ]">
          <div class="p-3 h-full">
            <Accordion value="0" :activeIndex="[0]">
              <AccordionPanel value="0">
                <AccordionHeader>
                  <!-- Hamburger and Assistant -->
                   <div class="flex gap-2">
                    <Button
                      icon="pi pi-bars"
                      @click="toggleSidebar"
                      rounded
                      text
                      v-tooltip="'Toggle Nodes/Notes View'"
                      aria-label="Toggle Nodes/Notes View"
                    />
                    <Button
                      icon="pi pi-lightbulb"
                      @click="toggleAssistant"
                      rounded
                      text
                      v-tooltip="'Toggle AI assistant'"
                      aria-label="Toggle AI assistant"
                    />
                  </div>
                  <Breadcrumb :model="breadcrumbItems" />                  
                </AccordionHeader>
                <AccordionContent>
                  <Card style="width: 100%">
                    <template #title>
                      {{ currentNote?.title }}
                    </template>
                    <template #content>
                      <div id="vditor"></div>

                      <div class="p-2">
                        <Button
                          label="Save"
                          icon="pi pi-save"
                          class="p-button-sm p-button-outlined p-ml-4"
                          @click="handleSaveNote"
                          v-tooltip="'Save item (Alt+W/Cmd+W)'"
                        />
                      </div>
                    </template>
                  </Card>
                </AccordionContent>
              </AccordionPanel>
            </Accordion>
          </div>
        </div>

        <!-- AI Assistant -->
         <template v-if="showAssistant">
          <div :class="[
                  {
                    'col-3': showSidebar && showAssistant,  // assistant smaller when sidebar visible
                    'col-5': !showSidebar && showAssistant,
                    'hidden': !showAssistant
                  },
                  'relative p-0'
                ]">
            <!-- AI assistant UI here -->
             <p> I am your assitant !</p>
          </div>
        </template>
      </div>
    </Panel>
  </div>

        
        

    <!-- About Dialog -->
    <Dialog
      v-model:visible="aboutDialogVisible"
      header="About NoteNode"
      :style="{ width: '400px' }"
      modal
      showCloseIcon
      :closable="true"
      :draggable="false"
      :resizable="false"
    >
      <p>  <img alt="NoteNode Logo" src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg" class="about-logo" /> </p>

      <p> User: {{ user }}</p>

      <p><strong>NoteNode</strong> is an advanced note-taking application.</p>
      <p>Version: 0.0.0</p>
      <p>Created by: Julien BOUCARON</p>      
    </Dialog>

  <!-- Network Error Dialog -->
   <Dialog
   v-model:visible="networkErrorDialogVisible"
      header="Network Error"
      :style="{ width: '600px' }"
      modal
      showCloseIcon
      :closable="true"
      :draggable="false"
      :resizable="true"
    >
      <p>A network error occured </p>

      <p> Error Message : <br> 
        {{ networkErrorDialogMessage }}
        </p>
    </Dialog>

    <!-- Rename Title Dialog -->
    <Dialog v-model:visible="renameNoteDialogVisible" header="Rename Note" :modal="true" :closable="false" width="400px">
    <div class="p-fluid">
      <div class="p-field">
        <label class="m-1" for="rename-input">New Title</label>
        <InputText id="rename-input" v-model="renameInput" placeholder="Enter the new title" />
      </div>
    </div>
    <div class="p-d-flex p-jc-end p-1">
      <Button label="Cancel" class="p-button-secondary m-1" @click="cancelNoteRename" />
      <Button label="Confirm" class="p-button-primary m-1" @click="confirmNoteRename" />
    </div>
  </Dialog>

  <!-- New Note Dialog -->
  <Dialog v-model:visible="newNoteDialogVisible" header="New Note" :modal="true" :closable="false" width="400px">
    <div class="p-fluid">
      <div class="p-field">
        <label class="m-1" for="newnote-input">Title</label>
        <InputText id="newnote-input" v-model="newNoteInput" placeholder="Enter the title of the note" />
      </div>
    </div>
    <div class="p-d-flex p-jc-end p-1">
      <Button label="Cancel" class="p-button-secondary m-1" @click="cancelNewNote" />
      <Button label="Confirm" class="p-button-primary m-1" @click="confirmNewNote" />
    </div>
  </Dialog>

  <!-- Delete Note Dialog -->
  <Dialog v-model:visible="deleteNoteDialogVisible" header="Delete Note" :modal="true" :closable="false" width="400px">
    <div class="p-fluid">     
        <div class="p-field p-d-flex p-ai-center">
        <i class="pi pi-exclamation-triangle" style="font-size: 2rem; color: var(--yellow-500); margin-right: 1rem;"></i>
        <p>Are you sure you want to delete this note? You can undo this action later if needed.</p>    
      </div>
    </div>
    <div class="p-d-flex p-jc-end p-1">
      <Button label="Cancel" class="p-button-secondary m-1" @click="cancelDeleteNote" />
      <Button label="Confirm" class="p-button-primary m-1" @click="confirmDeleteNote" />
    </div>
  </Dialog>

   <!-- New Node Dialog -->
   <Dialog v-model:visible="newNodeDialogVisible" header="New Node" :modal="true" :closable="false" width="400px">
    <div class="p-fluid">
      <div class="p-field">
        <label class="m-1" for="newnode-input">Title</label>
        <InputText id="newnode-input" v-model="newNodeInput" placeholder="Enter the title of the node" />
      </div>
    </div>
    <div class="p-d-flex p-jc-end p-1">
      <Button label="Cancel" class="p-button-secondary m-1" @click="cancelNewNode" />
      <Button label="Confirm" class="p-button-primary m-1" @click="confirmNewNode" />
    </div>
  </Dialog>


   <!-- Delete Node Dialog -->
   <Dialog v-model:visible="deleteNodeDialogVisible" header="Delete Node" :modal="true" :closable="false" width="400px">
    <div class="p-fluid">     
        <div class="p-field p-d-flex p-ai-center">
        <i class="pi pi-exclamation-triangle" style="font-size: 2rem; color: var(--yellow-500); margin-right: 1rem;"></i>
        <p>Are you sure you want to delete this node? You can undo this action later if needed.</p>    
      </div>
    </div>
    <div class="p-d-flex p-jc-end p-1">
      <Button label="Cancel" class="p-button-secondary m-1" @click="cancelDeleteNode" />
      <Button label="Confirm" class="p-button-primary m-1" @click="confirmDeleteNode" />
    </div>
  </Dialog>

   <!-- Rename Node Dialog -->
   <Dialog v-model:visible="renameNodeDialogVisible" header="Rename Node" :modal="true" :closable="false" width="400px">
    <div class="p-fluid">
      <div class="p-field">
        <label class="m-1" for="rename-input">New Name</label>
        <InputText id="rename-input" v-model="renameNodeInput" placeholder="Enter the new name" />
      </div>
    </div>
    <div class="p-d-flex p-jc-end p-1">
      <Button label="Cancel" class="p-button-secondary m-1" @click="cancelNodeRename" />
      <Button label="Confirm" class="p-button-primary m-1" @click="confirmNodeRename" />
    </div>
  </Dialog>

  <!-- History Dialog -->
  <Dialog v-model:visible="historyDialogVisible"  header="History"  :style="{ width: '50vw' }">
    <div class="grid">
                                               
      <div class="col-3">  
      <!-- DataTable -->
      <DataTable 
        v-model:selection="selectedHistoryEntry"
        :value="historyEntries" 
        selectionMode="single"
        dataKey="id"
        @rowSelect="onRowHistorySelect"
      >
        <Column field="createDate" header="Creation Date"></Column>        
      </DataTable>
      </div>

      <!-- Selected Entry Viewer -->
      <div class="col-9">
        <Card style="width: 100%" class="p-mb-4">                        
        <template #title> {{ currentNote?.title }}</template>
        <template #content>
          <div id="vditorHistory"></div>                                                                                                                    
        </template>
        </Card>
      </div>
    </div>

    <!-- Footer with Close Button -->
    <template #footer>
      <Button label="Close" icon="pi pi-times" @click="closeDialogHistory" />
    </template>
  </Dialog>



<!-- Attachment Note Dialog -->
   <Dialog v-model:visible="attachmentDialogVisible" header="Attachments and Uploads" :modal="true" :closable="false" :style="{ width: '80vw' }">
    <div class="p-fluid">
     <DataTable :value="attachments" :paginator="true" :rows="10" responsiveLayout="scroll"
               @row-click="onRowAttachmentClick"  selectionMode="single"  v-model:selection="selectedAttachment">
        <Column field="sha256Signature" header="SHA256" :style="{ maxWidth: '300px', overflowWrap: 'anywhere' }" />
        <Column field="filename" header="Filename" />
        <Column field="sizeBytes" header="Size (Bytes)"/>                  
        <Column field="mimeType" header="MIME Type" />
        <Column field="createdAt" header="Created At"/>          
        <Column field="isDeleted" header="Deleted">
          <template #body="{ data }">
            <Tag :value="data.isDeleted ? 'Yes' : 'No'" :severity="data.isDeleted ? 'danger' : 'success'" />
          </template>
        </Column>
    </DataTable>
    </div>
    <div class="p-d-flex p-jc-end p-1">      
      <Button label="Close" class="p-button-primary m-1" @click="closeDialogAttachment" />
      <Button label="Insert" class="p-button-primary m-1" @click="insertDialogAttachment" />
    </div>
  </Dialog>


  </template>
  
  <script lang="ts">
  import { defineComponent, ref, onMounted, onUnmounted, computed } from 'vue';
  
  import Panel from 'primevue/panel';
  import Card from 'primevue/card'; // PrimeVue Card component
  import Button from 'primevue/button'; // PrimeVue Button component
  import Footer from '../components/Footer.vue'; // Optional footer component
  import InputText from 'primevue/inputtext';
  import Tree, { TreeSelectionKeys } from 'primevue/tree';
  import {TreeNode} from 'primevue/treenode';
  
  import Accordion from 'primevue/accordion';
  import AccordionPanel from 'primevue/accordionpanel';
  import AccordionHeader from 'primevue/accordionheader';
  import AccordionContent from 'primevue/accordioncontent';
  import Menubar from 'primevue/menubar';
  import Menu from 'primevue/menu';
  import Dialog from 'primevue/dialog';
  import DataTable from 'primevue/datatable';
  import Column from 'primevue/column';
  import ConfirmDialog from 'primevue/confirmdialog';
  import Breadcrumb from 'primevue/breadcrumb';
  import { useConfirm } from "primevue/useconfirm";
  import Tooltip from 'primevue/tooltip'; 
  



  import Vditor from "vditor";
  import "vditor/dist/index.css";
  

  import axios, { AxiosResponse, AxiosRequestConfig, RawAxiosRequestHeaders } from 'axios';

  import { NoteNode } from '../models/NoteNode';
  import { Note } from '../models/Note';
  import { SuggestionItem } from '../models/SuggestionItem';  

  import { useUserStore } from '../stores/userStore';
  import { NoteHistory } from '../models/NodeHistory';  
  import { AutoComplete, AutoCompleteOptionSelectEvent } from 'primevue';
  import { useToast } from 'primevue/usetoast';
  import { NoteAttachment } from '../models/NoteAttachment';
  import { RefSymbol } from '@vue/reactivity';


  
  export default defineComponent({
    
    name: 'Browse',
    components: {
      Card,
      Button,
      Footer,
      InputText,
      Panel,
      Tree,
      Accordion,
      AccordionPanel,
      AccordionHeader,
      AccordionContent,
      Menubar,
      Menu,
      Dialog,
      DataTable,
      Column,
      ConfirmDialog,
      Breadcrumb,
      AutoComplete
    },

    directives: {
    'tooltip': Tooltip,
    },

    setup() {
       
        const confirm = useConfirm();

        const vditorContent = ref('');
        const vditorHistoryContent = ref('');
        const vditorInstance = ref<Vditor | null>(null); // Ref to store Vditor instance
        const vditorHistoryInstance = ref<Vditor | null>(null); // Ref to store Vditor history instance


        const searchQuery = ref('');
        const treeData = ref<TreeNode[]>([]);
        const currentNote = ref();
        const selectedKeys = ref({}); // Object to store selected node keys
        const selectedNote = ref(null); // Object to store selected note key

        const user = ref('');


        /** BEGIN SIDE BAR STUFF */      
        const showSidebar = ref(true)
        const showAssistant = ref(false);
        const sidebarWidth = ref(300) // Initial width in px

        const toggleSidebar = () => {
          showSidebar.value = !showSidebar.value
        }

        // Resizing logic
        let startX = 0
        let startWidth = 0

        const startResize = (event: MouseEvent) => {
          startX = event.clientX
          startWidth = sidebarWidth.value
          document.addEventListener('mousemove', onResize)
          document.addEventListener('mouseup', stopResize)
        }

        const onResize = (event: MouseEvent) => {
          const delta = event.clientX - startX
          sidebarWidth.value = Math.max(150, startWidth + delta) // min 150px
        }

        const stopResize = () => {
          document.removeEventListener('mousemove', onResize)
          document.removeEventListener('mouseup', stopResize)
        }

        const toggleAssistant = () => {
            showAssistant.value = !showAssistant.value;
        }
        /** END SIDE BAR STUFF */
      


        const modelItems = ref([
          {
            label: "Node",
            icon: 'pi pi-folder',
            items: [
              {
                label: "New",
                icon: "pi pi-plus",
                command: () => handleNewNode(),
                tooltip: "Create a new node",
              },
              {
                label: "Rename",
                icon: "pi pi-pencil",
                command: () => handleRenameNode(),
              },
              { separator: true },
              {
                label: "Delete",
                icon: "pi pi-trash",
                command:() => handleDeleteNode(),
              },
              { separator: true },
              {
                label: "Refresh",
                icon: "pi pi-refresh",
                command:() => handleRefresh(),
                tooltip: "Refresh the Tree Node",
              },
            ]
          }
       ,   
      {
        label: "Note",
        icon: "pi pi-file",
        items: [
          {
            label: "New",
            icon: "pi pi-plus",
            command: () => handleNewNote(),
            tooltip: "Create a new note (Alt+N/Cmd+N)",
          },
          {
            label: "Rename",
            icon: "pi pi-pencil",
            command:() => handleRenameNote(),
            tooltip: "Rename a note (Alt+R/Cmd+R, F2)",
          },
          {
            label: "Save",
            icon: "pi pi-save",
            command:() =>  handleSaveNote(),
            tooltip: "Save a note (Alt+W/Cmd+W)",
          },
          { separator: true },
          {
            label: "Delete",
            icon: "pi pi-trash",
            command:() => handleDeleteNote(),
            tooltip: "Delete a note (Alt+D/Cmd+D)",
          },
          { separator: true },
          
        ],
      },
      {
        label: "Edit",
        icon: "pi pi-pencil",
        items: [
          {
            label: "Cut Note",
            icon: "pi pi-times",
            command:() => handleCut(),
            tooltip: "Cut a note (Alt+X/Cmd+X)",
          },
          {
            label: "Copy Note",
            icon: "pi pi-copy",
            command:() => handleCopy(),
            tooltip: "Copy a note (Alt+C/Cmd+C)",
          },
          {
            label: "Paste Note",
            icon: "pi pi-clipboard",
            command:() =>  handlePaste(),
            tooltip: "Paste a note (Alt+V/Cmd+V)",
          },
        ],
      },
      {
        label: "View",
        icon: "pi pi-eye",
        items: [
          { 
            label: "Font Increase",
            icon: "pi pi-plus",
            command:() => handleFontIncrease(),
            tooltip: "Increase the font size",
          },
          {
            label: "Font Decrease",
            icon: "pi pi-minus",
            command:() => handleFontDecrease(),
            tooltip: "Decrease the font size",
          },
          {
            label: "Font Defaults",
            icon: "pi pi-sliders-h",
            command:() => handleFontDefaults(),
            tooltip: "Reset the font size",
          },
          {
            label: "Day Mode",
            icon: "",
            command:() => dayMode(),
            tooltip: "Day Mode Display",
          },
          {
            label: "Night Mode",
            icon: "",
            command:() => nightMode(),
            tooltip: "Night Mode Diplay",
          }
        ],              
      },
      {
        label: "Help",
        icon: "pi pi-question",
        items: [
          {
            label: "Documentation",
            icon: "pi pi-book",
            tooltip: "Open Documentation",
          },
          {
            label: "About",
            icon: "pi pi-info-circle",
            command:() =>  showAboutDialog(),
            tooltip: "About the application",
          },
        ],
      },
    ]);

    const aboutDialogVisible = ref(false);    
    const showAboutDialog = () => {

      console.log('showAboutDialog ');

     

      const userStore = useUserStore();

      user.value = userStore.firstname + ' ' + userStore.lastname + ' (' + userStore.login + ')';

    
      aboutDialogVisible.value = true;
    };

    const networkErrorDialogVisible = ref(false);
    const networkErrorDialogMessage = ref('');
    const showNetworkErrorDialog = () => {
      networkErrorDialogVisible.value = true;
    };

    const renameNoteDialogVisible = ref(false);
    const renameNoteInput = ref('');

    const newNoteDialogVisible = ref(false);
    const newNoteInput = ref('');

    const deleteNoteDialogVisible = ref(false);

    const newNodeDialogVisible = ref(false);
    const newNodeInput = ref('');

    const deleteNodeDialogVisible = ref(false);

    const renameNodeDialogVisible = ref(false);
    const renameNodeInput = ref('');

    const nodeSelected = ref();
    const notesData = ref<Note[]>([]);


    const isDark = ref(false);

    const attachments = ref<NoteAttachment[]>([]);
    const selectedAttachment = ref(null);

    const toast = useToast();
    

    const getVDitorContent = () => {
        console.log('getVDitorContent called + ' + vditorInstance.value?.getValue());
        vditorContent.value = vditorInstance.value?.getValue() ?? 'No value';
    }

    const setVDitorContent = () => {
        console.log('setVDitorContent called + ');
        vditorInstance.value?.setValue('# Whatever works');
    }
    const getVDitorHistoryContent = () => {
        console.log('getVDitorHistoryContent called + ' + vditorHistoryInstance.value?.getValue());
        vditorHistoryContent.value = vditorHistoryInstance.value?.getValue() ?? 'No value';
    }

    const setVDitorHistoryContent = () => {
        console.log('setVDitorHistoryContent called + ');
        vditorHistoryInstance.value?.setValue('# Empty');
    }

    
    const handleCopy = () => console.log('Copy action triggered!');
    const handlePaste = () => console.log('Paste action triggered!');
    const handleCut = () => console.log('Cut action triggered!');
    

    const fontSize = ref(1); // Default font size in rem
    const handleFontIncrease = () => {      
      fontSize.value = parseFloat((fontSize.value + 0.1).toFixed(2));
      document.documentElement.style.setProperty("--app-font-size", `${fontSize.value}rem`);
    }
    const handleFontDecrease = () => {
      if (fontSize.value > 0.1) {
        fontSize.value = parseFloat((fontSize.value - 0.1).toFixed(2));
        document.documentElement.style.setProperty("--app-font-size", `${fontSize.value}rem`);
      }
    };
    const handleFontDefaults = () => {    
        fontSize.value = parseFloat('1.0');
        document.documentElement.style.setProperty("--app-font-size", `${fontSize.value}rem`);      
    };
  

    const dayMode = () => {
     console.log('dayMode');
      isDark.value = false; // Set to light mode
      // Update PrimeVue theme
         document.documentElement.classList.remove('my-app-dark'); // Remove dark mode class from document root
      // Update Vditor theme
      vditorInstance.value?.setTheme('classic');
        
    }
    const nightMode = () => {
      console.log('nightMode');      
      isDark.value = true; // Set to dark mode
      // Update PrimeVue theme
      document.documentElement.classList.add('my-app-dark'); // Add dark mode class to document root

      // Update Vditor theme      
      vditorInstance.value?.setTheme('dark');
    }

   

    const handleRefresh = () => { 
      console.log('RefreshNodeNotes'); 
      loadNodeNodes();
    }
    
    const handleHistory = () => {
      console.log('History');
      showHistory();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey) {
        switch (event.key.toLowerCase()) {
          case 'n': // Alt+N
            handleNewNote();
            event.preventDefault();
            break;
          case 'c': // Alt+C
            handleCopy();
            event.preventDefault();
            break;
          case 'v': // Alt+V
            handlePaste();
            event.preventDefault();
            break;
          case 'd': // Alt+D
            handleDeleteNote();
            event.preventDefault();
            break;
          case 'x': // Alt+X
            handleCut();
            event.preventDefault();
            break;
          case 'r': // Alt+R
            handleRenameNote();
            event.preventDefault();
            break;
          case 'w': // Alt+W
            handleSaveNote();
            event.preventDefault();
            break;          
        }
      } else {
        if (event.key === 'F2') { // F2 for Renaming
            handleRenameNote();
            event.preventDefault();
        } 
      }
    };

    onUnmounted(() => {
      window.removeEventListener('keydown', handleKeyDown);
    });

    onMounted(() => {

      handleRefresh();


      window.addEventListener('keydown', handleKeyDown);
      

      // Initialize Vditor and assign it to vditorInstance
      vditorInstance.value = new Vditor('vditor', {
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
          {
            hotkey: '',
            name: 'save',
            tipPosition: 's',
            tip: 'Save',
            className: 'right',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none"  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/>    <rect x="7" y="3" width="8" height="5" rx="1" ry="1"/>  <path d="M7 15h10v5H7z"/> </svg>',
            click () { handleSaveNote()}, 
          },
          "upload",
            {
              hotkey: '',
              name: 'sponsor',
              tipPosition: 's',
              tip: 'List Attachments',
              className: 'right',
              icon: '<svg t="1589994565028" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="2808" width="32" height="32"><path d="M506.6 423.6m-29.8 0a29.8 29.8 0 1 0 59.6 0 29.8 29.8 0 1 0-59.6 0Z" fill="#0F0F0F" p-id="2809"></path><path d="M717.8 114.5c-83.5 0-158.4 65.4-211.2 122-52.7-56.6-127.7-122-211.2-122-159.5 0-273.9 129.3-273.9 288.9C21.5 562.9 429.3 913 506.6 913s485.1-350.1 485.1-509.7c0.1-159.5-114.4-288.8-273.9-288.8z" fill="#FAFCFB" p-id="2810"></path><path d="M506.6 926c-22 0-61-20.1-116-59.6-51.5-37-109.9-86.4-164.6-139-65.4-63-217.5-220.6-217.5-324 0-81.4 28.6-157.1 80.6-213.1 53.2-57.2 126.4-88.8 206.3-88.8 40 0 81.8 14.1 124.2 41.9 28.1 18.4 56.6 42.8 86.9 74.2 30.3-31.5 58.9-55.8 86.9-74.2 42.5-27.8 84.3-41.9 124.2-41.9 79.9 0 153.2 31.5 206.3 88.8 52 56 80.6 131.7 80.6 213.1 0 103.4-152.1 261-217.5 324-54.6 52.6-113.1 102-164.6 139-54.8 39.5-93.8 59.6-115.8 59.6zM295.4 127.5c-72.6 0-139.1 28.6-187.3 80.4-47.5 51.2-73.7 120.6-73.7 195.4 0 64.8 78.3 178.9 209.6 305.3 53.8 51.8 111.2 100.3 161.7 136.6 56.1 40.4 88.9 54.8 100.9 54.8s44.7-14.4 100.9-54.8c50.5-36.3 108-84.9 161.7-136.6 131.2-126.4 209.6-240.5 209.6-305.3 0-74.9-26.2-144.2-73.7-195.4-48.2-51.9-114.7-80.4-187.3-80.4-61.8 0-127.8 38.5-201.7 117.9-2.5 2.6-5.9 4.1-9.5 4.1s-7.1-1.5-9.5-4.1C423.2 166 357.2 127.5 295.4 127.5z" fill="#141414" p-id="2811"></path><path d="M353.9 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2812"></path><path d="M659.3 415.6m-33.8 0a33.8 33.8 0 1 0 67.6 0 33.8 33.8 0 1 0-67.6 0Z" fill="#0F0F0F" p-id="2813"></path><path d="M411.6 538.5c0 52.3 42.8 95 95 95 52.3 0 95-42.8 95-95v-31.7h-190v31.7z" fill="#5B5143" p-id="2814"></path><path d="M506.6 646.5c-59.6 0-108-48.5-108-108v-31.7c0-7.2 5.8-13 13-13h190.1c7.2 0 13 5.8 13 13v31.7c0 59.5-48.5 108-108.1 108z m-82-126.7v18.7c0 45.2 36.8 82 82 82s82-36.8 82-82v-18.7h-164z" fill="#141414" p-id="2815"></path><path d="M450.4 578.9a54.7 27.5 0 1 0 109.4 0 54.7 27.5 0 1 0-109.4 0Z" fill="#EA64F9" p-id="2816"></path><path d="M256 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2817"></path><path d="M703.3 502.7a32.1 27.5 0 1 0 64.2 0 32.1 27.5 0 1 0-64.2 0Z" fill="#EFAFF9" p-id="2818"></path></svg>',
              click () { showAttachmentDialog() },
            },
           "|",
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


        upload: {
          url: '/api/attachments/upload',
          fieldName: 'file',
          multiple: false,
          max: 1000 * 1024 * 1024, // 1 GB limit for testing
          accept: 'image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,audio/*,video/*', // Optional: restrict to file types
          success: (vditor, responseText) => {
            try {
              console.log('response text = ' + responseText);
              const response = typeof responseText === "string"
                ? JSON.parse(responseText)
                : responseText; // fallback if already an object

              console.log("Parsed upload response:", response);

              const isImage = response.mimeType && response.mimeType.startsWith("image/");

              if ( response?.isDuplicated) {
                console.log('The uploaded file already existing, skipping and retrieveing the existing file');
                toast.add({ severity: 'success', summary: 'Duplicate', detail: 'File already exists, we used the existing entry', life: 3000 });
              } else {
                toast.add({ severity: 'success', summary: 'Upload', detail: 'Upload saved successfully!', life: 3000 });
              }
              
              

              if (isImage) {
                console.log('isImage true');
                vditorInstance.value?.insertValue(`![${response.filename}](/api/attachments/download/${response.sha256Signature})`);
              } else {
                console.log('isImage false');
                vditorInstance.value?.insertValue(`[${response.filename}](/api/attachments/download/${response.sha256Signature})`);
              }
            } catch (err) {
              console.error("Invalid response from upload API:", responseText);
            }
          },
          error: (msg) => {
            console.error("Upload failed:", msg);
          },
        },


        
        after() {
          // Update vditorContent after editor initialization
          vditorContent.value = vditorInstance.value?.getValue() ?? '';          
        },
      });



     
      
    });


    const loadNodeNodes = () => {
      console.log('loadNodeNodes called');

      const url = '/api/notenodes/active';
      axios.get(url) 
        .then(function (response) {
          // handle success
          console.log(response);
          console.log('Success');
          if ( response !== null && response !== undefined ) {
            // Update tree data
            const data: NoteNode[] = response.data;
            
            if ( data !== null && data !== undefined ) {
              treeData.value = [];
              const hashtable: { [id: string]: any } = {}; // Hashtable for parent-child mapping

              // Populate hashtable with initial nodes
              data.forEach((node) => {
                hashtable[node.id] = {
                  label: node.name,
                  children: [],
                  data: node,
                  key: node.id
                };
              });
                

              // Build the tree structure using parent-child relationships
              data.forEach((node) => {
                if (node.parentId === null || node.parentId === undefined) {
                  // Root nodes (no parent)
                  treeData.value.push(hashtable[node.id]);
                } else {
                  // Child nodes (has a parent)
                  if (hashtable[node.parentId]) {
                    hashtable[node.parentId].children.push(hashtable[node.id]);
                  } else {
                    console.warn(
                      `Parent node with ID ${node.parentId} not found for node ${node.id}`
                    );
                  }
                }
              });                                          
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

    }


    const onNodeSelect = (event: any) => {
      console.log('event ' + JSON.stringify(event));
      if ( event !== undefined && event !== null ) {

       
        if (event.data) {                  

          const nodeId = event.data.id;
          nodeSelected.value = event.data;
          console.log('Fetching details for notenode ID:', nodeId);
        
          notesData.value = [];

          const url = '/api/notes/parent/' + event.data.id;
          axios.get(url) 
          .then(function (response) {
            // handle success
            console.log(response);
            console.log('Success');
            if ( response !== null && response !== undefined ) {
              // Update notes data   
              if ( response.data !== undefined && response.data !== null ) {                
                notesData.value = response.data;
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


        }
      } else {
        selectedKeys.value = {}; // Reset selectionKeys to an empty object
      }
    };

    const onNodeUnselect = (event: any) => {
      console.log('event ' + JSON.stringify(event));
      nodeSelected.value = null;
    }


    const onRowClick = (event: any) => {
      const clickedRow = event.data; 
      // Check for unsaved changes
      if (vditorContent.value !== vditorInstance.value?.getValue()) {
        confirm.require({
          message: 'You have unsaved changes. Do you want to discard them?',
          header: 'Unsaved Changes',
          icon: 'pi pi-exclamation-triangle',
          accept: () => {            
            loadRowContent(clickedRow);
          },
          reject: () => {
            console.log('User rejected action due to unsaved changes.');
          },
        });
      } else {        
        loadRowContent(clickedRow);
      }
    };

    const loadRowContent = (rowData: any) => {
      vditorInstance.value?.setValue(rowData.content);
      vditorContent.value = vditorInstance.value?.getValue()?vditorInstance.value?.getValue():'';      
      currentNote.value = rowData;
    };

    const handleSaveNote = () => { 
      console.log('Save action triggered!'); 
      if ( vditorInstance.value !== undefined && vditorInstance.value !== null &&
           currentNote.value !== null && currentNote !== undefined ) {

            // Prevent to save the same content
            if (  vditorContent.value === vditorInstance.value?.getValue() ) {
              console.warn('handleSave() - still the same content - skipping');
              return;
            }
            
            vditorContent.value = vditorInstance.value?.getValue();

            const note : Note = {
              id: currentNote.value.id,
              title: currentNote.value.title,
              content: vditorContent.value,
              createDate: currentNote.value.createDate,
              parentNotenodeId: currentNote.value.parentNotenodeId,
              active: currentNote.value.active
            };

          const url = '/api/notes';
          axios.post(url, note) 
          .then(function (response) {
            // handle success
            console.log(response);
            console.log('Success');

            toast.add({ severity: 'success', summary: 'Saved', detail: 'Note saved successfully!', life: 3000 });

            if ( response !== null && response !== undefined ) {
              const noteToUpdate = notesData.value.find((t: Note) => t.id === currentNote.value.id);
              if (noteToUpdate) {
                Object.assign(noteToUpdate, note);
              } else {
                console.error('After save - cannot find the row in the list to update...');
              }
            }                
          })
          .catch(function (error) {
            // handle error
            console.error('Error ' + error);
            networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
             
            toast.add({severity: 'error', summary: 'Save Failed', detail: error?.message || 'An error occurred while saving.', life: 5000});

            showNetworkErrorDialog();
          })
          .finally(function () {
            // always executed
          });


      }
    }


    const handleRenameNote = () => {
      console.log('Rename action triggered!');
      if (vditorInstance.value !== undefined && vditorInstance.value !== null &&
          currentNote.value !== null && currentNote.value !== undefined) {
        // Set the rename input to the current title and show the rename dialog
        renameNoteInput.value = currentNote.value.title;
        renameNoteDialogVisible.value = true;
      }
    };

    const confirmNoteRename = () => { 
      console.log('Rename confirmed:', renameNoteInput.value);

      if (!renameNoteInput.value.trim()) {
        alert('The title cannot be empty!');
        renameNoteDialogVisible.value = false;
        return;
      }

      if ( vditorInstance.value !== undefined && vditorInstance.value !== null &&
           currentNote.value !== null && currentNote !== undefined ) {

          const url = '/api/notes/' + currentNote.value.id + '/rename'; // /notes/{noteId}/rename
          axios.patch(url, {
            newTitle: renameNoteInput.value
          }) 
          .then(function (response) {
            // handle success
            console.log(response);
            console.log('Success');
            renameNoteDialogVisible.value = false;
            if ( response !== null && response !== undefined ) {
              const note : Note = {
                id: currentNote.value.id,
                title: renameNoteInput.value,
                content: vditorContent.value, // we can rename before saving
                createDate: currentNote.value.createDate,
                parentNotenodeId: currentNote.value.parentNotenodeId,
                active: currentNote.value.active
              };

              const noteToUpdate = notesData.value.find((t: Note) => t.id === currentNote.value.id);
              if (noteToUpdate) {
                Object.assign(noteToUpdate, note);
              } else {               
                console.error('After save - cannot find the row in the list to update...');
              }
            }                
          })
          .catch(function (error) {
            renameNoteDialogVisible.value = false;
            // handle error
            console.error('Error ' + error);            
            networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
            showNetworkErrorDialog();
          })
          .finally(function () {
            // always executed
          });



      }
    }
    


    const cancelNoteRename = () => {
      console.log('Rename canceled');
      renameNoteDialogVisible.value = false;
    };


    const handleNewNote = () => {
      console.log('NewNote action triggered!');   
        newNoteDialogVisible.value = true;      
    };

    const confirmNewNote = () => { 
      console.log('NewNote confirmed:', renameNoteInput.value);

      if (!newNoteInput.value.trim()) {
        alert('The title cannot be empty!');
        newNoteDialogVisible.value = false;
        return;
      }

      const note : Note = {
              id: null,
              title: newNoteInput.value,
              content: '',
              createDate: new Date().toISOString(),
              parentNotenodeId: nodeSelected.value.id, //selected parent
              active: true
            };

      const url = '/api/notes';
      axios.post(url, note) 
      .then(function (response) {
        // handle success
        console.log(response);
        console.log('Success');
        if ( response !== null && response !== undefined ) {
         // Map the response data into the correct Note structure
        const createdNote: Note = {
          id: response.data.id,
          title: response.data.title,
          content: response.data.content,
          createDate: response.data.createDate,
          parentNotenodeId: response.data.parentNotenodeId,
          active: response.data.active
        };

        // Add the created note to the notesData array
        notesData.value = [...notesData.value, createdNote]; // Update the array reference

        // Select the last note created
        vditorInstance.value?.setValue(createdNote.content);
        vditorContent.value = vditorInstance.value?.getValue()?vditorInstance.value?.getValue():'';      
        currentNote.value = createdNote;
  
        }  
        newNoteDialogVisible.value = false;              
      })
      .catch(function (error) {
        newNoteDialogVisible.value = false;
        // handle error
        console.error('Error ' + error);
        networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
        showNetworkErrorDialog();
      })
      .finally(function () {
        // always executed
      });

    };


    const cancelNewNote= () => {
      console.log('NewNote canceled');
      newNoteDialogVisible.value = false;
    };


    const handleDeleteNote = () => { 
      console.log('Delete action triggered!');    
      if (vditorInstance.value !== undefined && vditorInstance.value !== null &&
          currentNote.value !== null && currentNote.value !== undefined) {        
          deleteNoteDialogVisible.value = true;
      }
    }; 
    
    const confirmDeleteNote = () => {
      console.log('ConfirmDeleteNote triggered !');
      if ( currentNote.value !== null && currentNote.value !== undefined ) {

        const noteId = currentNote.value.id;
        const url = `/api/notes/${noteId}`;

      axios.delete(url)
      .then(function (response) {
        // handle success
        console.log(response);
        console.log('Note deleted successfully!');
        
        // Remove the note from the local notesData array
        const noteIndex = notesData.value.findIndex(note => note.id === noteId);
        if (noteIndex !== -1) {
          notesData.value.splice(noteIndex, 1);          
        } else {
          console.warn('Note was not found in the local list.');
        }
        vditorInstance.value?.setValue('');
        vditorContent.value = vditorInstance.value?.getValue()?vditorInstance.value?.getValue():'';    
        currentNote.value = null;
       
      })
      .catch(function (error) {
        // handle error
        console.error('Error deleting note:', error);
        networkErrorDialogMessage.value = `Error deleting note. URL: ${url}. Error: ${error.message}`;
        networkErrorDialogVisible.value = true;
        newNoteDialogVisible.value = false;
      })
      .finally(function () {        
        deleteNoteDialogVisible.value = false;
      });

      
      }
      deleteNoteDialogVisible.value = false;
    };

    const cancelDeleteNote= () => {
      console.log('DeleteNote canceled');
      deleteNoteDialogVisible.value = false;
    };


    // Build a hashtable with id as pk from the Tree
    function generateNodeHashtable(treeNodes: TreeNode[]): Record<string, TreeNode> {
      const hashtable: Record<string, TreeNode> = {};

      function traverse(nodes: TreeNode[]) {
        nodes.forEach(node => {
          if (node.data && node.data.id) {
            hashtable[node.data.id] = node; // Store the node in the hashtable using its ID
        } 
          if (node.children && node.children.length > 0) {
            traverse(node.children); // Recursively process child nodes
          }
        });
      }

      traverse(treeNodes);
      return hashtable;
    }

    // Function to get the breadcrumb model for PrimeVue Breadcrumb component
    const computeBreadcrumb = (nodeSelected, notesData) => {
      if (!nodeSelected || !currentNote.value) {
        return [];
      }

      let breadcrumb = [];
      let currentNode = nodeSelected; 
      
      // console.log('currentNode start = ' + JSON.stringify(currentNode));
      // console.log('currentNote = ' + JSON.stringify(currentNote.value));
      if ( currentNode.id !== currentNote.value.parentNotenodeId ) {
        return undefined;
      }

      
      

      const mTreeData:TreeNode[] = treeData.value;
      // console.log('treeData = ' + JSON.stringify(mTreeData));

      const hashtable = generateNodeHashtable(mTreeData);

      // Loop through the tree nodes to create the breadcrumb path
      while (currentNode) {
        breadcrumb.unshift({ label: currentNode.name, url: '#' }); // Add parent nodes first        
        const newTreeNode = hashtable[currentNode.parentId];
        
        // console.log('newTreeNode update = ' + JSON.stringify(newTreeNode));
 
        if ( newTreeNode !== undefined && newTreeNode !== null ) {
          currentNode = newTreeNode.data;
        }
        else {
          currentNode = undefined;
        }
      }

      // Add the note title at the end
      breadcrumb.push({ label: currentNote.value.title, url: '#' });

      return breadcrumb;
    };

    // Computed property for the breadcrumb model (PrimeVue expects an array of objects with 'label' and 'url')
    const breadcrumbItems = computed(() => {
      const copy = breadcrumbItems.value;
      const newValue =  computeBreadcrumb(nodeSelected.value, notesData.value);
      if ( newValue !== undefined ) {
        return newValue;
      }
      return copy;
    });

    const handleNewNode= () => {
      console.log('NewNode ');
      newNodeDialogVisible.value = true;
    };

    const cancelNewNode= () => {
      console.log('NewNode canceled');
      newNodeDialogVisible.value = false;
    };



     // Function to add a child in the treeData by key
        // Used for newNode
        const updateNewNodeAppendChild = (key, newChild) => {
          const traverseAndUpdate = (nodes) => {
            for (const node of nodes) {
              if (node.key === key) {
                console.log('Value found = ' + key + ' update done');
                // Add the newChild
                node.children.unshift(newChild);
                return true; // Stop traversal once the node is found
              }
              if (node.children && node.children.length > 0) {
                if (traverseAndUpdate(node.children)) {
                  return true;
                }
              }
            }
            return false; // Node not found
          };

          // Start traversing from the root
          if (!traverseAndUpdate(treeData.value)) {
            console.warn(`Node with key '${key}' not found.`);
          }
        };


    const confirmNewNode= () => {
      
      if (!newNodeInput.value.trim()) {
          alert('The name cannot be empty!');
          newNodeDialogVisible.value = false;
          return;
      }

      let parent = null;
      // If a node is selected we create a son, otherwise we put on the top level
      if ( nodeSelected.value !== null && nodeSelected.value !== undefined ) {
        parent = nodeSelected.value.id;
      }

      const url = '/api/notenodes';
      const node: NoteNode  = {
        id:  null,
        name: newNodeInput.value, // Name of the node
        parentId: parent, // Foreign key reference to parent node (optional, string)
        createDate: new Date().toISOString(), // Creation date (ISO format string)
        active: true, // Active flag        
      };
      axios.post(url, node)
      .then(function (response) {
          // handle success
          console.log(response);
        console.log('Success');
        if ( response !== null && response !== undefined ) {                    
          // Update UI
          node.id = response.data.id;
          const newNode: TreeNode = {
              key: response.data.id,
              label: node.name,
              data: node,
              children: []
            };

          if ( parent === null ) { // Top node                        
            treeData.value.unshift(newNode);
          } else { // Find the note to update
            updateNewNodeAppendChild(parent, newNode);
          }
        }
      })
      .catch(function (error) {
        newNodeDialogVisible.value = false;
        // handle error
        console.error('Error ' + error);
        networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
        showNetworkErrorDialog();
      })
      .finally(function () {
        // always executed
      });



      newNodeDialogVisible.value = false;
    };



    const handleRenameNode= () => {
      console.log('RenameNode');
      if ( nodeSelected.value !== null && nodeSelected.value !== undefined  ) {
        renameNodeInput.value = nodeSelected.value.name;
        renameNodeDialogVisible.value = true;
      }
    };
    


       

    const cancelNodeRename= () => {
      console.log('RenameNode canceled');
      renameNodeDialogVisible.value = false;
    };


     // Function to update a field in the treeData by key
        // Used for rename
        const updateTreeNodeField = (key, newValue) => {
          const traverseAndUpdate = (nodes) => {
            for (const node of nodes) {
              if (node.key === key) {
                console.log('Value found = ' + key + ' update done');
                // Update the fields
                node.label = newValue;
                node.data.name = newValue;
                return true; // Stop traversal once the node is found
              }
              if (node.children && node.children.length > 0) {
                if (traverseAndUpdate(node.children)) {
                  return true;
                }
              }
            }
            return false; // Node not found
          };

          // Start traversing from the root
          if (!traverseAndUpdate(treeData.value)) {
            console.warn(`Node with key '${key}' not found.`);
          }
        };


    const confirmNodeRename= () => {
      
      console.log('Rename confirmed:', renameNodeInput.value);

        if (!renameNodeInput.value.trim()) {
          alert('The title cannot be empty!');
          renameNodeDialogVisible.value = false;
          return;
        }

        if ( nodeSelected.value !== null && nodeSelected.value !== undefined ) {

            const url = '/api/notenodes/' + nodeSelected.value.id + '/rename'; 
            axios.patch(url, {
              newTitle: renameNodeInput.value
            }) 
            .then(function (response) {
              // handle success
              console.log(response);
              console.log('Success');
              renameNoteDialogVisible.value = false;
              if ( response !== null && response !== undefined ) {
                //Update tree UI
                updateTreeNodeField(nodeSelected.value.id, renameNodeInput.value);
              }                
            })
            .catch(function (error) {
              renameNodeDialogVisible.value = false;
              // handle error
              console.error('Error ' + error);            
              networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
              showNetworkErrorDialog();
            })
            .finally(function () {
              // always executed
            });



        }


      renameNodeDialogVisible.value = false;
    };

    const handleDeleteNode= () => {
      deleteNodeDialogVisible.value = true;
    };

    const cancelDeleteNode= () => {
      console.log('DeleteNode canceled');
      deleteNodeDialogVisible.value = false;
    };

    const confirmDeleteNode= () => {
      console.log('ConfirmDeleteNode triggered !');
      console.log(JSON.stringify(nodeSelected.value));
      if ( nodeSelected.value !== null && nodeSelected.value !== undefined ) {

        const nodeId = nodeSelected.value.id;
        const url = `/api/notenodes/${nodeId}`;

        axios.delete(url)
        .then(function (response) {
          // handle success
          console.log(response);
          console.log('Node deleted successfully!');
          
          console.log('top to remove = ' + JSON.stringify( nodeSelected.value));

          // Update UI remove node
          if ( nodeSelected.value.parentId === null ||nodeSelected.value.parentId === undefined ) {
            // Remove top 
            treeData.value = treeData.value.filter(node => node.key !== nodeSelected.value.id);
          } else {

            // Function to recursively remove a node by key
            const removeNode = (nodes: TreeNode[], nodeKey: string): TreeNode[] => {
              return nodes.filter(node => {
                if (node.key === nodeKey) {
                  return false; // Remove the matching node
                }
                if (node.children) {
                  node.children = removeNode(node.children, nodeKey); // Check in children
                }
                return true;
              });
            };

            // Go in the tree and remove the child
            treeData.value = removeNode(treeData.value, nodeSelected.value.id);
          }
        
          // Clear the selected node
          nodeSelected.value = null;

        })
        .catch(function (error) {
          // handle error
          console.error('Error deleting node:', error);
          networkErrorDialogMessage.value = `Error deleting node. URL: ${url}. Error: ${error.message}`;
          networkErrorDialogVisible.value = true;
          newNodeDialogVisible.value = false;
        })
        .finally(function () {        
          deleteNodeDialogVisible.value = false;
        });

      
      }
      deleteNodeDialogVisible.value = false;      
    };


    const formatShortDate = (createDate: Date) => {      
      const d = new Date(createDate);
      const dShort = d.toISOString().split('T')[0];
      return dShort;  
    };


    const historyDialogVisible = ref(false);
    const selectedHistoryEntry = ref(null); // Object to store selected note history key
    const historyEntries = ref<NoteHistory[]>([]);

    const showHistory = () => {

      if ( selectedNote.value === undefined || selectedNote.value === null ) {
        return;
      }


      // Show dialog box
      historyDialogVisible.value = true;
    

      console.log('selectedNote = ' + JSON.stringify(selectedNote.value));

      const url = '/api/notesHistory/' + selectedNote.value?.id;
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


          console.log('After init for VDitor history');         


        },
      });

    }, 100);
    }

    const closeDialogHistory = () => {
      historyDialogVisible.value = false;
    }
    const onRowHistorySelect = (event: any)  => {
      const clickedRow = event.data; 


      console.log('onRowHistorySelect = ' + JSON.stringify(clickedRow));

      // Update content
      vditorHistoryInstance.value?.setValue(clickedRow.content);

    }

    const filteredNotesSearch = ref<Note[]>([]); 
    const fetchSearchResults = async (query: string) => {
      try {
        const searchUrl = '/api/notes/search';
        const response = await axios.get(searchUrl, { params: { query: query } });

        if (response.data) {
          filteredNotesSearch.value = response.data;
        }
      } catch (error) {
       console.error('Error fetching search results:', error);
      }
    };


    // Search function that will filter both tree and content data
    const searchItems = async () => {
      const query = searchQuery.value.toLowerCase();

    
    // Function to find matching nodes (including children)
    const findMatchingNodes = (nodes) => {
      return nodes
        .flatMap((node) => {
          const matches = node.label.toLowerCase().includes(searchQuery.value.toLowerCase());

          // If the node itself matches, return it
          if (matches) {
           // console.log('Matching node = ' + JSON.stringify(node));
            return [node];
          }

          // If the node has children, check them recursively
          if (node.children) {
            return findMatchingNodes(node.children);
          }

          // Return an empty array if there are no matches
          return [];
        });
    };
    // Filter tree data based on the query
    const filteredTree = findMatchingNodes(treeData.value);

      // Filter search all current notes title
      const filteredNote = notesData.value.filter( (note) => 
        note.title.toLowerCase().includes(query)
      );
     // console.log('filteredNote = ' + JSON.stringify(filteredNote) );
      
      // Filter search all current notes content      
      await fetchSearchResults(query);


      // Merge tree and content suggestions
      let suggestions : SuggestionItem[] = [
        ...filteredTree.map((item) => ({ label: item.label, type: 'tree', item: item, loaded: true })),
        ...filteredNote.map((item) => ({ label: item.title, type: 'note', item: item, loaded: true })),
        ...filteredNotesSearch.value.map((item) => ({ label: item.title, type: 'note', item: item, loaded: false }))
      ];
     
      // console.log('suggestions = ' + JSON.stringify(suggestions));

      return suggestions;
    };

    // Filtered suggestions for autocomplete
    const filteredSuggestions = ref([]);
    const onAutocompleteSearch = async () => {
      filteredSuggestions.value = await searchItems();
    };

    // Icon for Autocomplete search
    const getIcon = (option: SuggestionItem) => {
      const iconMap = {
        tree: "pi pi-folder",        
        note: "pi pi-file",       
        // Add more mappings as needed
      };
      
      return iconMap[option.type] || "pi pi-question"; // Default icon if type is unknown
    };


  function findNodeById(nodes: TreeNode[], targetId: string ): TreeNode | null {
    for (const node of nodes) {
      // Check if the current node matches the target id
      if (node.data.id === targetId) {
        return node;
      }
      // If children exist, search recursively
      if (node.children && node.children.length > 0) {
        const found = findNodeById(node.children, targetId);
        if (found) {
          return found;
        }
      }
    }
    // Return null if not found in any node or its children
    return null;
  }

    // Programmatically select a node with custom metadata
    const selectNodeByKey = (nodeKey) => {
      selectedKeys.value = { [nodeKey]: true }; // Set the node as selected
    };

    const onAutocompleteSelect = (event: AutoCompleteOptionSelectEvent) => {
      // console.log('onAutocompleteSelect = ' + JSON.stringify(event));
      if (event !== null && event !== undefined ) {
          const type = event.value.type;
          const item = event.value.item;

          if ( type === 'tree') {
            if ( item !== null && item !== undefined ) {
              onNodeSelect({data: item.data});   
              // console.log('item = ' + JSON.stringify(item));
              // console.log('selectedNodeByKEy = ' + JSON.stringify(selectedKeys.value));
              selectNodeByKey(item.key);                        
            }
          } 
          else if ( type === 'note' ) {
            if ( item !== null && item !== undefined )  {
             // console.log('item = ' + JSON.stringify(item));
             if ( event.value.loaded ) {
                onRowClick({data: item});
                selectedNote.value = item;
             } 
             else {
              console.log('Load the node, then load the note ' + JSON.stringify(item));
              console.log('Whole tree = ' + JSON.stringify(treeData.value));
                // Update tree
                const node = findNodeById(treeData.value, item.parentNotenodeId);
                if ( node === null ) {
                  console.error('Node not found cannot be null for ' + JSON.stringify(item));
                } else {
                  selectNodeByKey(item.parentNotenodeId);
                  onNodeSelect({data: node.data});                 
                }
                // Update note
                onRowClick({data: item});
                selectedNote.value = item;
             }
            }
          } else {
            console.warn('onAutocompleteSelect unknown type = ' + type);
          }

      }
    }

  const attachmentDialogVisible = ref(false);
  const showAttachmentDialog = () => {
      console.log('showAttachmentDialog ');  

      const url = '/api/attachments/list';
      axios.get(url)
        .then( function (response) {
          console.log(response);
          console.log('Success');
          if ( response !== null && response !== undefined ) {
            
            const data: NoteAttachment[] = response.data;
            attachments.value = data;

             attachmentDialogVisible.value = true;
          }
        })
        .catch( function(error) {
          // handle error
          console.error('Error ' + error);
          networkErrorDialogMessage.value = 'URL was = ' + url  + ' error = ' + error;
          showNetworkErrorDialog();
        })
        .finally(function () {
        // always executed
      });
      

     
  };
  const closeDialogAttachment = () => {
      attachmentDialogVisible.value = false;
  }
  const onRowAttachmentClick = (event: any) => {
      const clickedRow = event.data; 
      console.log('onRowAttachmentClick = ' + JSON.stringify(clickedRow));
  }
  const insertDialogAttachment = () => {
      console.log('insertDialogAttachment');
      if ( selectedAttachment.value !== null && selectedAttachment.value !== undefined ) {
        console.log(' attachment = ' + JSON.stringify(selectedAttachment.value));
        const response : NoteAttachment = selectedAttachment.value;
        const isImage = response.mimeType && response.mimeType.startsWith("image/");
        
        

         if (isImage) {
           console.log('isImage true');
           vditorInstance.value?.insertValue(`![${response.filename}](/api/attachments/download/${response.sha256Signature})`,false);         
         } else {
            console.log('isImage false');
            vditorInstance.value?.insertValue(`[${response.filename}](/api/attachments/download/${response.sha256Signature})`, false);            
         }                
        
         
      }
  }
    

    return {
      searchQuery,
      treeData,      
      selectedKeys,
      vditorInstance, // Expose the Vditor instance
      getVDitorContent,
      setVDitorContent,
      vditorContent, // Expose the content  of the Vditor      
      handleCopy,
      handlePaste,
      handleDeleteNote,
      handleCut,
      handleRenameNote,
      handleSaveNote,      
      handleRefresh,
      modelItems,
      aboutDialogVisible,
      loadNodeNodes,
      networkErrorDialogVisible,
      networkErrorDialogMessage,
      onNodeSelect,
      onNodeUnselect,
      nodeSelected,
      notesData,            
      currentNote,
      selectedNote,
      onRowClick,
      renameNoteDialogVisible,
      cancelNoteRename,
      confirmNoteRename,
      renameInput: renameNoteInput,
      newNoteDialogVisible,
      cancelNewNote,
      confirmNewNote,
      newNoteInput,
      deleteNoteDialogVisible,
      cancelDeleteNote,
      confirmDeleteNote,
      breadcrumbItems,
      handleNewNode,
      handleRenameNode,
      handleDeleteNode,
      newNodeDialogVisible,
      deleteNodeDialogVisible,
      renameNodeDialogVisible,
      newNodeInput,
      renameNodeInput,
      cancelNewNode,
      confirmNewNode,
      cancelDeleteNode,
      confirmDeleteNode,
      cancelNodeRename,
      confirmNodeRename,
      user,
      formatShortDate,
      handleHistory,
      historyDialogVisible,
      closeDialogHistory,
      onRowHistorySelect,
      selectedHistoryEntry,
      historyEntries,
      vditorHistoryInstance,
      getVDitorHistoryContent,
      setVDitorHistoryContent,
      vditorHistoryContent,  
      filteredSuggestions,
      onAutocompleteSearch,
      getIcon,
      onAutocompleteSelect,
      attachmentDialogVisible,
      closeDialogAttachment,
      attachments,
      selectedAttachment,
      onRowAttachmentClick,
      insertDialogAttachment,      
      showSidebar,
      toggleSidebar,
      sidebarWidth,
      startResize,
      onResize,
      stopResize,
      toggleAssistant,
      showAssistant
    };
    },
  });
  </script>
  
  <style scoped>
  /* Scoped CSS for Home Page */
 
 
  p {
    font-size: 1.1rem;
  }
  
  button {
    font-size: 1.2rem;
  }

  /* Add styles to control the image size */
.header-image {
  width: 5vw; /* Minimum width 10% of the viewport */
  max-width: 10vw; /* Maximum width 15% of the viewport */
  object-fit: contain; /* To maintain aspect ratio of the image */
}

/* Ensure input takes full width inside its container */
.full-width-input {
  width: 100%; /* Force the width to 100% */
  box-sizing: border-box; /* Ensure padding/border are included in width */
}


.about-logo {
  width: 360px;      /* Set the desired width */
  height: auto;      /* Maintain aspect ratio */
  display: block;    /* Prevent any inline display issues */
  margin-bottom: 16px; /* Optional: Add some margin below the image */
}


/* Optional: Fine-tune dark mode if Aura's default isn't perfect */
.my-app-dark {
  /* These can be removed if Aura handles dark mode fully */
  --surface-ground: #1e1e1e;
  --text-color: #ffffff;
   color: #cccccc; /* Your perfect text color for dark mode */
  /* Add transition for smooth switch */
  transition: background-color 0.3s, color 0.3s;
}


/* Dark mode customization for Vditor with your new trick */
.vditor--dark {
  /* --panel-background-color: #d1d1d1; */ /* Light gray background for better contrast */
  --panel-background-color: #2F363D; /* Very dark gray background - same color as editing */
}

  </style>
<template>     
      <div class="grid">
        <Panel class="col-12 p-mb-4">
            <template #header>
                <div class="p-pt-4"> 
                    <img alt="NoteNode Logo" src="../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg"  class="header-image" />
                </div>            
            </template>
            
            <div class="grid">
                <!-- Search Bar at the Top -->
                <div class="col-12">
                    <InputText                    
                        placeholder="Search..."
                        class="p-inputtext-sm p-mr-2"
                    />
                    <Button
                        label="Search"
                        icon="pi pi-search"
                        class="p-button-sm p-button-outlined"                  
                    />
                </div>            

                    
                <!-- Left Sidebar with Tree -->
                <div class="col-3" >
                    <Accordion value="0">
                        <AccordionPanel value="0">
                            <AccordionHeader>Tree</AccordionHeader>
                            <AccordionContent>                            
                                        <Tree :value="treeData" />                                
                            </AccordionContent>
                        </AccordionPanel>
                    </Accordion>
                </div>
                

                <!-- Middle Content Area -->
                <div class="col-9">
                    <Accordion value="0">
                        <AccordionPanel value="0">
                            <AccordionHeader></AccordionHeader>
                            <AccordionContent>
                                <Card style="width: 100%" class="p-mb-4">                        
                                <template #title>Title</template>
                                <template #content>
                                    <div id="vditor"></div>
                                    <div>
                                        <Button
                                    label="Get Content"
                                    icon="pi"
                                    class="p-button-sm p-button-outlined"                  
                                    @click="getVDitorContent"
                                />  <Button
                                    label="Set Content"
                                    icon="pi"
                                    class="p-button-sm p-button-outlined"                  
                                    @click="setVDitorContent"
                                />
                                        <p>
                                            Output: {{vditorContent}}
                                        </p>
                                    </div>
                                </template>
                                </Card>
                            </AccordionContent>
                        </AccordionPanel>
                    </Accordion>
                </div>
            </div>      
            </Panel>
        </div>                                     
  </template>
  
  <script lang="ts">
  import { defineComponent, ref, onMounted } from 'vue';
  
  import Panel from 'primevue/panel';
  import Card from 'primevue/card'; // PrimeVue Card component
  import Button from 'primevue/button'; // PrimeVue Button component
  import Footer from '../components/Footer.vue'; // Optional footer component
  import InputText from 'primevue/inputtext';
  import Tree from 'primevue/tree';
  
  import Accordion from 'primevue/accordion';
  import AccordionPanel from 'primevue/accordionpanel';
  import AccordionHeader from 'primevue/accordionheader';
  import AccordionContent from 'primevue/accordioncontent';



  import Vditor from "vditor";
  import "vditor/dist/index.css";

  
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
      AccordionContent
    },

   
    setup() {
        const vditorContent = ref('');
        const vditorInstance = ref<Vditor | null>(null); // Ref to store Vditor instance


        const searchQuery = ref('');
        const treeData = ref([
      {
        label: 'Root 1',
        children: [
          { label: 'Child 1.1' },
          { label: 'Child 1.2' },
        ],
      },
      {
        label: 'Root 2',
        children: [
          { label: 'Child 2.1' },
          { label: 'Child 2.2' },
        ],
      },
    ]);

    const performSearch = () => {
      console.log('Searching for:', searchQuery.value);
      // Add your search functionality here
    };

    const getVDitorContent = () => {
        console.log('getVDitorContent called + ' + vditorInstance.value?.getValue());
        vditorContent.value = vditorInstance.value?.getValue() ?? 'No value';
    }

    const setVDitorContent = () => {
        console.log('setVDitorContent called + ');
        vditorInstance.value?.setValue('# Whatever works');
    }

    onMounted(() => {
      // Initialize Vditor and assign it to vditorInstance
      vditorInstance.value = new Vditor('vditor', {
        value: '# Loading', // Initial value
        height: 'auto',
        lang: 'en_US',
        theme: 'classic',
        // toolbar: ['emoji', 'headings', 'bold', 'italic', 'list'],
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
          // Update vditorContent after editor initialization
          vditorContent.value = vditorInstance.value?.getValue() ?? '';
        },
      });

      // Listen to content changes in Vditor and update vditorContent
      // Forget this
      /* vditorInstance.value?.event.after('input', () => {
        vditorContent.value = vditorInstance.value?.getValue() ?? '';
      }); */
    });


    return {
      searchQuery,
      treeData,
      performSearch,
      vditorInstance, // Expose the Vditor instance
      getVDitorContent,
      setVDitorContent,
      vditorContent // Expose the content  of the Vditor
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


  </style>
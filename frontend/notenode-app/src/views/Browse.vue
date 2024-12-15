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
                    <Tree :value="treeData" />
                </div>

                <!-- Middle Content Area -->
                <div class="col-9">
                    <Card style="width: 100%" class="p-mb-4">                        
                    <template #title>Title</template>
                    <template #content>
                        <p>Content.</p>
                    </template>
                    </Card>
                </div>
            </div>      
            </Panel>
        </div>                                     
  </template>
  
  <script lang="ts">
  import { defineComponent, ref } from 'vue';
  
  import Panel from 'primevue/panel';
  import Card from 'primevue/card'; // PrimeVue Card component
  import Button from 'primevue/button'; // PrimeVue Button component
  import Footer from '../components/Footer.vue'; // Optional footer component
  import InputText from 'primevue/inputtext';
  import Tree from 'primevue/tree';
  
  export default defineComponent({
    name: 'Browse',
    components: {
      Card,
      Button,
      Footer,
      InputText,
      Panel,
      Tree
    },

    setup() {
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

    return {
      searchQuery,
      treeData,
      performSearch,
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
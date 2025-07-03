<template>
    <div class="p-d-flex">   
      <Card style="width: 100%" class="p-mb-4">
        <template #title>Nothing to see here</template>
        <template #content>
            <img src='../assets/images/ebfd04a6-a6a1-4ffd-a84b-a7a76ec881f9.jpg' class="login-image"></img>
            <p class="p-text-center">              
            NoteNode: Sorry unknown page.
            </p>            
        </template>
      </Card>
      </div>
  </template>
  
  <script lang="ts">
  import { defineComponent } from 'vue';
  
  import Card from 'primevue/card'; // PrimeVue Card component
  
  export default defineComponent({
    name: 'NotFoundPage',
    components: {
      Card,      
    },
    setup() {
     
    },
  });
  </script>
  
  <style scoped>
  /* Scoped CSS for Home Page */
  .p-d-flex {
    min-height: 90vh; /* Full screen height */
  }
  
  .p-text-center {
    text-align: center;
  }
  
  p {
    font-size: 1.1rem;
  }
  
  button {
    font-size: 1.2rem;
  }
   /* Add styles to control the image size */
.login-image {
  width: 25vw; /* Minimum width 10% of the viewport */
  max-width: 50dvh; /* Maximum width 15% of the viewport */
  object-fit: contain; /* To maintain aspect ratio of the image */
}
  </style>
import { defineStore } from 'pinia';

interface UserMetadata {
  login: string;
  email: string;
  firstname: string;
  lastname: string;  
}

export const useUserStore = defineStore('user', {

  state: (): UserMetadata => ({
    login: '',
    email: '',
    firstname: '',
    lastname: '',    
  }),

  actions: {
    /**
     * Updates the user's metadata
     * @param metadata - Partial<UserMetadata>
     */
    setUserMetadata(metadata: Partial<UserMetadata>) {
      console.log('Updating user metadata:', metadata);
      Object.assign(this, metadata);
    },

    /**
     * Resets the user's metadata
     */
    clearUserMetadata() {
      console.log('Clearing user metadata');
      this.login = '';
      this.email = '';
      this.firstname = '';
      this.lastname = '';      
    },
  },

  getters: {
    /**
     * Get the full name of the user
     */
    fullName: (state) => `${state.firstname} ${state.lastname}`.trim(),
  },
});

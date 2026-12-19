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
      // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.
      Object.assign(this, metadata);
    },

    /**
     * Resets the user's metadata
     */
    clearUserMetadata() {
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

import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AppUser } from '@app-types/domain';

interface SessionState {
  user: AppUser | null;
  darkMode: boolean;
  setUser: (user: AppUser | null) => void;
  toggleDarkMode: () => void;
}

const secureStorage = {
  getItem: async (name: string) => (await SecureStore.getItemAsync(name)) ?? null,
  setItem: async (name: string, value: string) => {
    await SecureStore.setItemAsync(name, value);
  },
  removeItem: async (name: string) => {
    await SecureStore.deleteItemAsync(name);
  },
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      darkMode: false,
      setUser: (user) => set({ user }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
    }),
    {
      name: 'session-store',
      storage: createJSONStorage(() => secureStorage),
      partialize: (state) => ({ user: state.user, darkMode: state.darkMode }),
    }
  )
);

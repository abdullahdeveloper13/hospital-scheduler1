import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AppUser } from '@app-types/domain';

interface SessionState {
  user: AppUser | null;
  initialized: boolean;
  darkMode: boolean;
  setUser: (user: AppUser | null) => void;
  setInitialized: (initialized: boolean) => void;
  clearSession: () => void;
  toggleDarkMode: () => void;
}

const secureStorage = {
  getItem: async (name: string) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(name);
      }
      return null;
    }
    return (await SecureStore.getItemAsync(name)) ?? null;
  },
  setItem: async (name: string, value: string) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(name, value);
      }
      return;
    }
    await SecureStore.setItemAsync(name, value);
  },
  removeItem: async (name: string) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(name);
      }
      return;
    }
    await SecureStore.deleteItemAsync(name);
  },
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      initialized: false,
      darkMode: false,
      setUser: (user) => set({ user }),
      setInitialized: (initialized) => set({ initialized }),
      clearSession: () => set({ user: null, initialized: true }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
    }),
    {
      name: 'session-store',
      storage: createJSONStorage(() => secureStorage),
      partialize: (state) => ({ user: state.user, darkMode: state.darkMode }),
    }
  )
);

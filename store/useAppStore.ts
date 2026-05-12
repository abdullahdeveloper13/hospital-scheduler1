/**
 * ZUSTAND GLOBAL STATE MANAGEMENT STORE
 * 
 * WHAT IS ZUSTAND:
 * ================
 * Lightweight state management library for React/React Native
 * Alternative to Redux with simpler syntax and less boilerplate
 * 
 * WHY ZUSTAND OVER REDUX:
 * - No action types needed
 * - No boilerplate reducers
 * - Simple subscription model
 * - Smaller bundle size
 * - Perfect for React Native
 * 
 * STORE STRUCTURE:
 * =================
 * Single centralized store for:
 * 1. Authentication state (user, isAuthenticated)
 * 2. UI state (loading, error messages)
 * 3. Appointment data (current appointment, list)
 * 4. Chat data (current chat, messages)
 * 5. User preferences (theme, notifications)
 * 
 * HOW IT WORKS:
 * ==============
 * 1. Component calls useAppStore hook
 * 2. Hook returns state and actions
 * 3. Component renders based on state
 * 4. User triggers action (e.g., login)
 * 5. State updates
 * 6. Zustand notifies all subscribers
 * 7. Components re-render with new state
 * 
 * BENEFITS:
 * - No prop drilling (pass through components)
 * - Centralized data source
 * - Easy to debug (Zustand DevTools)
 * - Type-safe with TypeScript
 * - Persistent storage support
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  Appointment,
  Chat,
  Message,
  Notification,
  AuthState,
  LoadingState,
} from '@types/index';

/**
 * APP STORE INTERFACE
 * Defines all state and actions available in the store
 */
interface AppStore {
  // ===== AUTHENTICATION STATE =====
  user: User | null;
  isAuthenticated: boolean;
  authLoading: LoadingState;
  authError: string | null;
  setUser: (user: User | null) => void;
  setAuthLoading: (state: LoadingState) => void;
  setAuthError: (error: string | null) => void;
  logout: () => void;

  // ===== APPOINTMENT STATE =====
  appointments: Appointment[];
  currentAppointment: Appointment | null;
  appointmentLoading: LoadingState;
  appointmentError: string | null;
  setAppointments: (appointments: Appointment[]) => void;
  setCurrentAppointment: (appointment: Appointment | null) => void;
  addAppointment: (appointment: Appointment) => void;
  updateAppointment: (appointment: Appointment) => void;
  setAppointmentLoading: (state: LoadingState) => void;
  setAppointmentError: (error: string | null) => void;

  // ===== CHAT STATE =====
  chats: Chat[];
  currentChat: Chat | null;
  messages: Message[];
  chatLoading: LoadingState;
  chatError: string | null;
  setChats: (chats: Chat[]) => void;
  setCurrentChat: (chat: Chat | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setChatLoading: (state: LoadingState) => void;
  setChatError: (error: string | null) => void;

  // ===== NOTIFICATION STATE =====
  notifications: Notification[];
  unreadCount: number;
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  setUnreadCount: (count: number) => void;

  // ===== UI STATE =====
  darkMode: boolean;
  toggleDarkMode: () => void;
  globalLoading: boolean;
  setGlobalLoading: (loading: boolean) => void;
  globalError: string | null;
  setGlobalError: (error: string | null) => void;
  globalSuccess: string | null;
  setGlobalSuccess: (message: string | null) => void;
}

/**
 * CREATE ZUSTAND STORE
 * 
 * MIDDLEWARE STACK:
 * 1. devtools: Enable Redux DevTools for debugging
 * 2. persist: Automatically save state to AsyncStorage
 * 
 * PERSISTENCE:
 * - Selected fields persisted to AsyncStorage
 * - Survives app restart
 * - Automatically restored on app launch
 * - Example: user theme preference, recently viewed doctors
 */
export const useAppStore = create<AppStore>()(
  devtools(
    persist(
      (set, get) => ({
        // ========================================================
        // AUTHENTICATION STATE & ACTIONS
        // ========================================================
        user: null,
        isAuthenticated: false,
        authLoading: 'idle',
        authError: null,

        setUser: (user) =>
          set({
            user,
            isAuthenticated: !!user,
          }),

        setAuthLoading: (state) =>
          set({
            authLoading: state,
          }),

        setAuthError: (error) =>
          set({
            authError: error,
          }),

        logout: () =>
          set({
            user: null,
            isAuthenticated: false,
            appointments: [],
            chats: [],
            messages: [],
            currentAppointment: null,
            currentChat: null,
          }),

        // ========================================================
        // APPOINTMENT STATE & ACTIONS
        // ========================================================
        appointments: [],
        currentAppointment: null,
        appointmentLoading: 'idle',
        appointmentError: null,

        setAppointments: (appointments) =>
          set({
            appointments,
          }),

        setCurrentAppointment: (appointment) =>
          set({
            currentAppointment: appointment,
          }),

        addAppointment: (appointment) =>
          set((state) => ({
            appointments: [appointment, ...state.appointments],
          })),

        updateAppointment: (appointment) =>
          set((state) => ({
            appointments: state.appointments.map((apt) =>
              apt.id === appointment.id ? appointment : apt
            ),
            currentAppointment:
              state.currentAppointment?.id === appointment.id
                ? appointment
                : state.currentAppointment,
          })),

        setAppointmentLoading: (state) =>
          set({
            appointmentLoading: state,
          }),

        setAppointmentError: (error) =>
          set({
            appointmentError: error,
          }),

        // ========================================================
        // CHAT STATE & ACTIONS
        // ========================================================
        chats: [],
        currentChat: null,
        messages: [],
        chatLoading: 'idle',
        chatError: null,

        setChats: (chats) =>
          set({
            chats,
          }),

        setCurrentChat: (chat) =>
          set({
            currentChat: chat,
          }),

        setMessages: (messages) =>
          set({
            messages,
          }),

        addMessage: (message) =>
          set((state) => ({
            messages: [...state.messages, message],
          })),

        setChatLoading: (state) =>
          set({
            chatLoading: state,
          }),

        setChatError: (error) =>
          set({
            chatError: error,
          }),

        // ========================================================
        // NOTIFICATION STATE & ACTIONS
        // ========================================================
        notifications: [],
        unreadCount: 0,

        setNotifications: (notifications) =>
          set({
            notifications,
          }),

        addNotification: (notification) =>
          set((state) => ({
            notifications: [notification, ...state.notifications],
            unreadCount: state.unreadCount + 1,
          })),

        setUnreadCount: (count) =>
          set({
            unreadCount: count,
          }),

        // ========================================================
        // UI STATE & ACTIONS
        // ========================================================
        darkMode: false,

        toggleDarkMode: () =>
          set((state) => ({
            darkMode: !state.darkMode,
          })),

        globalLoading: false,

        setGlobalLoading: (loading) =>
          set({
            globalLoading: loading,
          }),

        globalError: null,

        setGlobalError: (error) =>
          set({
            globalError: error,
          }),

        globalSuccess: null,

        setGlobalSuccess: (message) =>
          set({
            globalSuccess: message,
          }),
      }),
      {
        name: 'hospital-scheduler-store',
        storage: AsyncStorage,
        // Only persist these fields
        partialize: (state) => ({
          user: state.user,
          isAuthenticated: state.isAuthenticated,
          darkMode: state.darkMode,
        }),
      }
    )
  )
);

/**
 * EXAMPLE USAGE IN COMPONENTS:
 * ============================
 * 
 * // In a React component
 * import { useAppStore } from '@store/useAppStore';
 * 
 * export function LoginScreen() {
 *   const { user, setUser, authLoading, setAuthLoading } = useAppStore();
 * 
 *   const handleLogin = async (email, password) => {
 *     setAuthLoading('loading');
 *     try {
 *       const user = await loginService(email, password);
 *       setUser(user); // Update global state
 *       setAuthLoading('success');
 *     } catch (error) {
 *       setAuthLoading('error');
 *     }
 *   };
 * 
 *   return (
 *     <View>
 *       <TouchableOpacity onPress={() => handleLogin('user@email.com', 'password')}>
 *         <Text>{authLoading === 'loading' ? 'Logging in...' : 'Login'}</Text>
 *       </TouchableOpacity>
 *     </View>
 *   );
 * }
 * 
 * STATE PERSISTENCE EXAMPLE:
 * ==========================
 * When user logs in:
 * 1. setUser() is called with user object
 * 2. Zustand automatically saves to AsyncStorage
 * 3. On app restart, state is restored from AsyncStorage
 * 4. User doesn't need to login again
 * 5. Only happens for fields in "partialize" function
 */

/**
 * PERFORMANCE OPTIMIZATION - SELECTORS
 * ====================================
 * For complex selectors that filter/transform state
 * Use custom hooks to prevent unnecessary re-renders
 */
export const useUserData = () => useAppStore((state) => state.user);
export const useAuthLoading = () => useAppStore((state) => state.authLoading);
export const useAppointments = () => useAppStore((state) => state.appointments);
export const useChats = () => useAppStore((state) => state.chats);
export const useMessages = () => useAppStore((state) => state.messages);
export const useNotifications = () => useAppStore((state) => state.notifications);
export const useDarkMode = () => useAppStore((state) => state.darkMode);

/**
 * ADVANCED USAGE - DERIVED STATE
 * =============================
 * Create selectors that compute new values from state
 * Useful for filtering, sorting, or calculating values
 */
export const useUpcomingAppointments = () =>
  useAppStore((state) => {
    const now = new Date();
    return state.appointments.filter(
      (apt) => new Date(apt.appointmentDate) > now && apt.status === 'confirmed'
    );
  });

export const useUnreadChats = () =>
  useAppStore((state) => state.chats.filter((chat) => chat.unreadCount > 0));

export const useUnreadNotifications = () =>
  useAppStore((state) =>
    state.notifications.filter((notif) => !notif.isRead)
  );

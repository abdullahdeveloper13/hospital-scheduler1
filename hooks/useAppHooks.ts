/**
 * CUSTOM REACT HOOKS - DATA FETCHING & STATE MANAGEMENT
 * 
 * PURPOSE:
 * ========
 * Encapsulate business logic in reusable hooks
 * Separate data fetching from UI components
 * Make components cleaner and easier to test
 * 
 * ARCHITECTURE:
 * =============
 * Each hook follows pattern:
 * 1. Takes input parameters (IDs, filters)
 * 2. Fetches data from service
 * 3. Updates Zustand store
 * 4. Returns loading/error/data states
 * 5. Manages cleanup on unmount
 * 
 * INTEGRATION:
 * ============
 * Hooks use:
 * - Services (Firebase calls)
 * - Zustand store (global state)
 * - React hooks (useState, useEffect, useCallback)
 */

import { useEffect, useCallback, useRef } from 'react';
import { useAppStore } from '@store/useAppStore';
import * as authService from '@services/authService';
import * as appointmentService from '@services/appointmentService';
import * as chatService from '@services/chatService';
import * as notificationService from '@services/notificationService';
import { Doctor, Hospital, DoctorCategory, Review } from '@types/index';
import { firestore } from '@firebase/config';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

/**
 * USE AUTH HOOK
 * 
 * BACKEND LOGIC:
 * - On app start, restore persistent login
 * - Check if user is already authenticated
 * - Load user profile from Firestore
 * - Return authentication state
 * 
 * USAGE:
 * const { user, isAuthenticated, authLoading } = useAuth();
 * 
 * EXAMPLE IN COMPONENT:
 * function App() {
 *   const { isAuthenticated } = useAuth();
 *   
 *   return isAuthenticated ? <HomeScreen /> : <LoginScreen />;
 * }
 */
export const useAuth = () => {
  const { user, setUser, authLoading, setAuthLoading } = useAppStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const restoreLogin = async () => {
      setAuthLoading('loading');
      try {
        const persistedUser = await authService.restorePersistentLoginService();
        if (persistedUser) {
          setUser(persistedUser);
          setAuthLoading('success');
        } else {
          setAuthLoading('idle');
        }
      } catch (error) {
        setAuthLoading('error');
      }
    };

    restoreLogin();
  }, [setUser, setAuthLoading]);

  return { user, isAuthenticated: !!user, authLoading };
};

/**
 * USE LOGIN HOOK
 * 
 * BACKEND LOGIC:
 * - Firebase Auth validates credentials
 * - Fetch user profile from Firestore
 * - Store auth token in secure storage
 * - Update global state
 * 
 * USAGE:
 * const { login, loading, error } = useLogin();
 * await login('user@email.com', 'password');
 */
export const useLogin = () => {
  const { setUser, setAuthLoading, setAuthError } = useAppStore();

  const login = useCallback(
    async (email: string, password: string) => {
      setAuthLoading('loading');
      setAuthError(null);
      try {
        const user = await authService.loginService({ email, password });
        setUser(user);
        setAuthLoading('success');
        return user;
      } catch (error: any) {
        const message = error.message || 'Login failed';
        setAuthError(message);
        setAuthLoading('error');
        throw error;
      }
    },
    [setUser, setAuthLoading, setAuthError]
  );

  return { login };
};

/**
 * USE LOGOUT HOOK
 * 
 * BACKEND LOGIC:
 * - Firebase Auth sign out
 * - Clear tokens from secure storage
 * - Reset global state
 * 
 * USAGE:
 * const { logout } = useLogout();
 * await logout();
 */
export const useLogout = () => {
  const { logout: clearStore } = useAppStore();

  const logout = useCallback(async () => {
    try {
      await authService.logoutService();
      clearStore();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }, [clearStore]);

  return { logout };
};

/**
 * USE APPOINTMENTS HOOK
 * 
 * BACKEND LOGIC:
 * - Fetch user's appointments from Firestore
 * - Set up real-time listener for live updates
 * - Filter by status and date range
 * - Update Zustand store
 * 
 * REAL-TIME UPDATES:
 * - When appointment is booked: appears in list
 * - When status changes: list updates
 * - No manual refresh needed
 * 
 * USAGE:
 * const { appointments, loading, error } = useAppointments(userId);
 */
export const useAppointmentsHook = (userId: string | null, userRole: string | null) => {
  const { appointments, setAppointments, appointmentLoading, setAppointmentLoading } =
    useAppStore();

  useEffect(() => {
    if (!userId || !userRole) return;

    setAppointmentLoading('loading');

    // Set up real-time listener
    const q = query(
      collection(firestore, 'appointments'),
      userRole === 'patient' ? where('patientId', '==', userId) : where('doctorId', '==', userId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const appointmentsList = snapshot.docs.map((doc) => ({
          ...doc.data(),
          appointmentDate: doc.data().appointmentDate.toDate(),
          createdAt: doc.data().createdAt.toDate(),
          updatedAt: doc.data().updatedAt.toDate(),
        }));
        setAppointments(appointmentsList);
        setAppointmentLoading('success');
      },
      (error) => {
        console.error('Appointments listener error:', error);
        setAppointmentLoading('error');
      }
    );

    return () => unsubscribe();
  }, [userId, userRole, setAppointments, setAppointmentLoading]);

  return { appointments, appointmentLoading };
};

/**
 * USE BOOK APPOINTMENT HOOK
 * 
 * BACKEND LOGIC:
 * - Validate time slot availability
 * - Use Firestore transaction to prevent double-booking
 * - Create appointment document
 * - Update user's appointments list
 * - Schedule appointment reminder
 * 
 * DOUBLE-BOOKING PREVENTION:
 * - Transactional booking ensures atomicity
 * - Another patient can't book same slot simultaneously
 * 
 * USAGE:
 * const { bookAppointment, loading } = useBookAppointment();
 * await bookAppointment(patientId, doctorId, slotId);
 */
export const useBookAppointment = () => {
  const { addAppointment, setAppointmentLoading, setAppointmentError } = useAppStore();

  const bookAppointment = useCallback(
    async (
      patientId: string,
      doctorId: string,
      hospitalId: string,
      slotId: string,
      consultationType: 'in-person' | 'video-call',
      reason: string
    ) => {
      setAppointmentLoading('loading');
      setAppointmentError(null);
      try {
        const appointment = await appointmentService.bookAppointmentService(
          patientId,
          doctorId,
          hospitalId,
          slotId,
          consultationType,
          reason
        );
        addAppointment(appointment);
        setAppointmentLoading('success');
        
        // Schedule reminder notifications
        const doctorQuery = query(collection(firestore, 'doctors'), where('id', '==', doctorId));
        const doctorSnap = await getDocs(doctorQuery);
        const doctorName = doctorSnap.docs[0]?.data().name || 'Doctor';
        await notificationService.scheduleAppointmentReminderService(
          new Date(appointment.appointmentDate),
          appointment.id,
          doctorName
        );
        
        return appointment;
      } catch (error: any) {
        setAppointmentError(error.message);
        setAppointmentLoading('error');
        throw error;
      }
    },
    [addAppointment, setAppointmentLoading, setAppointmentError]
  );

  return { bookAppointment };
};

/**
 * USE AVAILABLE SLOTS HOOK
 * 
 * BACKEND LOGIC:
 * - Fetch doctor's available time slots
 * - Filter for future dates
 * - Sort by start time
 * - Used for appointment booking UI
 * 
 * USAGE:
 * const { slots, loading } = useAvailableSlots(doctorId);
 */
export const useAvailableSlots = (doctorId: string) => {
  const [slots, setSlots] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  useEffect(() => {
    const fetchSlots = async () => {
      setLoading(true);
      try {
        const availableSlots = await appointmentService.getAvailableSlotsService(doctorId);
        setSlots(availableSlots);
      } catch (error) {
        console.error('Failed to fetch slots:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSlots();
  }, [doctorId]);

  return { slots, loading };
};

/**
 * USE CHATS HOOK
 * 
 * BACKEND LOGIC:
 * - Fetch all chats for user
 * - Set up real-time listener
 * - Sort by last message time
 * - Show unread badge count
 * 
 * REAL-TIME UPDATES:
 * - New messages move chat to top
 * - Unread count updates
 * - Typing indicators show in real-time
 * 
 * USAGE:
 * const { chats, loading } = useChats(userId);
 */
export const useChatsHook = (userId: string | null) => {
  const { chats, setChats, chatLoading, setChatLoading } = useAppStore();

  useEffect(() => {
    if (!userId) return;

    setChatLoading('loading');

    const q = query(collection(firestore, 'chats'), where('participantIds', 'array-contains', userId));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const chatsList = snapshot.docs.map((doc) => ({
          ...doc.data(),
          lastMessageTime: doc.data().lastMessageTime?.toDate(),
          createdAt: doc.data().createdAt.toDate(),
          updatedAt: doc.data().updatedAt.toDate(),
        }));
        setChats(chatsList);
        setChatLoading('success');
      },
      (error) => {
        console.error('Chats listener error:', error);
        setChatLoading('error');
      }
    );

    return () => unsubscribe();
  }, [userId, setChats, setChatLoading]);

  return { chats, chatLoading };
};

/**
 * USE MESSAGES HOOK
 * 
 * BACKEND LOGIC:
 * - Set up real-time listener for chat messages
 * - Auto-load new messages
 * - Mark messages as read when opened
 * - Handle message status (sending, sent, delivered, read)
 * 
 * USAGE:
 * const { messages, loading } = useMessagesHook(chatId);
 */
export const useMessagesHook = (chatId: string) => {
  const { messages, setMessages, setChatLoading } = useAppStore();

  useEffect(() => {
    if (!chatId) return;

    setChatLoading('loading');

    // Set up real-time listener
    const unsubscribe = chatService.setupMessageListener(
      chatId,
      (updatedMessages) => {
        setMessages(updatedMessages);
        setChatLoading('success');
      },
      (error) => {
        console.error('Message listener error:', error);
        setChatLoading('error');
      }
    );

    return () => unsubscribe();
  }, [chatId, setMessages, setChatLoading]);

  return { messages };
};

/**
 * USE SEND MESSAGE HOOK
 * 
 * BACKEND LOGIC:
 * - Create message document in Firestore
 * - Update chat's last message
 * - Real-time listener notifies receiver
 * - Handle optimistic updates
 * 
 * USAGE:
 * const { sendMessage, loading } = useSendMessage();
 * await sendMessage(chatId, 'Hello!');
 */
export const useSendMessage = () => {
  const { addMessage, setChatLoading } = useAppStore();

  const sendMessage = useCallback(
    async (
      chatId: string,
      senderId: string,
      senderName: string,
      content: string,
      messageType: 'text' | 'image' | 'document' = 'text',
      mediaUrl?: string
    ) => {
      setChatLoading('loading');
      try {
        const message = await chatService.sendMessageService(
          chatId,
          senderId,
          senderName,
          content,
          messageType,
          mediaUrl
        );
        addMessage(message);
        setChatLoading('success');
        return message;
      } catch (error) {
        setChatLoading('error');
        throw error;
      }
    },
    [addMessage, setChatLoading]
  );

  return { sendMessage };
};

/**
 * USE NOTIFICATIONS HOOK
 * 
 * BACKEND LOGIC:
 * - Set up real-time listener for notifications
 * - Calculate unread count
 * - Auto-mark as read when viewed
 * - Handle notification tap
 * 
 * USAGE:
 * const { notifications, unreadCount } = useNotificationsHook(userId);
 */
export const useNotificationsHook = (userId: string | null) => {
  const { notifications, unreadCount, setNotifications, setUnreadCount } = useAppStore();

  useEffect(() => {
    if (!userId) return;

    const q = query(
      collection(firestore, 'notifications'),
      where('userId', '==', userId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notificationsList = snapshot.docs.map((doc) => ({
        ...doc.data(),
        createdAt: doc.data().createdAt.toDate(),
        expiresAt: doc.data().expiresAt?.toDate(),
      }));
      setNotifications(notificationsList);
      
      // Calculate unread count
      const unreadNotifications = notificationsList.filter((notif) => !notif.isRead);
      setUnreadCount(unreadNotifications.length);
    });

    return () => unsubscribe();
  }, [userId, setNotifications, setUnreadCount]);

  return { notifications, unreadCount };
};

import React from 'react';

export default {
  useAuth,
  useLogin,
  useLogout,
  useAppointmentsHook,
  useBookAppointment,
  useAvailableSlots,
  useChatsHook,
  useMessagesHook,
  useSendMessage,
  useNotificationsHook,
};

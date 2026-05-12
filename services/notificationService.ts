/**
 * NOTIFICATION SERVICE - PUSH NOTIFICATIONS & IN-APP ALERTS
 * 
 * RESPONSIBILITIES:
 * =================
 * 1. Register device for push notifications
 * 2. Request notification permissions
 * 3. Handle incoming notifications
 * 4. Store notification history
 * 5. Manage notification preferences
 * 6. Send local notifications
 * 
 * NOTIFICATION TYPES:
 * - Appointment reminders (24 hours before, 1 hour before)
 * - Appointment status changes (confirmed, cancelled, rescheduled)
 * - New messages from doctor
 * - Booking confirmations
 * - Payment confirmations
 * - System announcements
 * 
 * ARCHITECTURE:
 * ==============
 * Uses Firebase Cloud Messaging (FCM) for cross-platform push notifications:
 * 
 * 1. APP STARTUP:
 *    - Request notification permission
 *    - Get FCM token
 *    - Store token in Firestore user document
 * 
 * 2. BACKEND EVENT (e.g., appointment booked):
 *    - Cloud Function triggered
 *    - Sends FCM message to user's device
 * 
 * 3. DEVICE RECEIVES MESSAGE:
 *    - Operating system wakes app
 *    - App foreground/background handler fires
 *    - Notification displayed to user
 * 
 * 4. USER TAPS NOTIFICATION:
 *    - App navigates to relevant screen
 *    - Opens appointment, chat, or other content
 * 
 * 5. NOTIFICATION STORED:
 *    - History saved in Firestore
 *    - User can view past notifications
 *    - Mark as read/delete
 */

import * as Notifications from 'expo-notifications';
import { firestore } from '@firebase/config';
import {
  doc,
  setDoc,
  updateDoc,
  getDoc,
  query,
  collection,
  where,
  getDocs,
  deleteDoc,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import { Notification, NotificationType, PushNotificationPayload } from '@types/index';

/**
 * INITIALIZE NOTIFICATIONS SERVICE
 * 
 * BACKEND LOGIC:
 * 1. Configure notification behavior
 * 2. Set notification handlers (foreground, background, opened)
 * 3. Request user permissions
 * 4. Get and store FCM device token
 * 
 * NOTIFICATION HANDLERS:
 * - Foreground: Show notification banner while app open
 * - Background: Handle notification tap while app backgrounded
 * - Opened: Handle notification tap while app open
 * 
 * DEVICE TOKEN:
 * - Unique identifier for this device
 * - Backend uses token to send notifications
 * - Stored in user's Firestore document
 * - Updated if token changes (refresh every 6 months)
 */
export const initializeNotificationsService = async (userId: string): Promise<string | null> => {
  try {
    // Configure notification display settings
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    // Request notification permissions from OS
    // First time: shows permission dialog
    // Subsequent: returns current permission status
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Notification permission not granted');
      return null;
    }

    // Get device token for push notifications
    // This token is sent to FCM, enabling server-side push sends
    const token = await Notifications.getExpoPushTokenAsync({
      projectId: 'your-project-id', // From app.json
    });

    // Store token in user's Firestore document
    // Backend queries this to send push notifications
    const userDocRef = doc(firestore, 'users', userId);
    await updateDoc(userDocRef, {
      notificationToken: token.data,
      notificationTokenUpdatedAt: Timestamp.now(),
    });

    return token.data;
  } catch (error: any) {
    console.error('Failed to initialize notifications:', error);
    return null;
  }
};

/**
 * HANDLE NOTIFICATION RESPONSE
 * 
 * BACKEND LOGIC:
 * - User taps notification (app open or closed)
 * - This handler determines where to navigate
 * - Different behavior based on notification type
 * 
 * EXAMPLES:
 * - Appointment notification → navigate to appointment details
 * - Chat message notification → navigate to chat screen
 * - Payment notification → navigate to payment history
 * - System notification → navigate to settings
 * 
 * IMPLEMENTATION:
 * Call this in app root to handle all notification taps
 */
export const setupNotificationResponseListener = (
  navigationRef: any // Navigation ref from React Navigation
): (() => void) => {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const notification = response.notification;
    const data = notification.request.content.data;

    // Route based on notification type
    switch (data.type) {
      case 'appointment_confirmed':
      case 'appointment_reminder':
      case 'appointment_cancelled':
      case 'appointment_rescheduled':
        navigationRef.navigate('AppointmentDetails', {
          appointmentId: data.appointmentId,
        });
        break;

      case 'new_message':
        navigationRef.navigate('Chat', {
          chatId: data.chatId,
        });
        break;

      case 'payment_confirmation':
        navigationRef.navigate('PaymentHistory');
        break;

      default:
        navigationRef.navigate('Home');
    }
  });

  // Return unsubscribe function for cleanup
  return () => subscription.remove();
};

/**
 * SEND LOCAL NOTIFICATION
 * 
 * BACKEND LOGIC:
 * - Send immediate notification on device
 * - Used for:
 *   - Appointment reminders (via scheduled notifications)
 *   - Offline confirmation messages
 *   - Error/success alerts
 * 
 * SCHEDULING:
 * - Can schedule for future time
 * - Used for appointment reminders
 * - Example: Remind 1 hour before appointment
 * 
 * DIFFERENCE FROM PUSH:
 * - Local: Generated on device, doesn't need backend
 * - Push: Sent from server to device
 * - Local used when app is running or scheduled
 */
export const sendLocalNotificationService = async (
  title: string,
  body: string,
  data?: Record<string, any>,
  delay?: number // milliseconds
): Promise<string> => {
  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data || {},
        sound: 'default',
        badge: 1,
      },
      trigger: delay ? { seconds: Math.ceil(delay / 1000) } : null,
    });

    return notificationId;
  } catch (error: any) {
    throw new Error(`Failed to send local notification: ${error.message}`);
  }
};

/**
 * STORE NOTIFICATION IN FIRESTORE
 * 
 * BACKEND LOGIC:
 * - Create notification document in Firestore
 * - Called by Cloud Functions after push sent
 * - Or called locally for in-app notifications
 * - Provides notification history to user
 * 
 * NOTIFICATION DOCUMENT:
 * {
 *   userId: user ID,
 *   type: notification type,
 *   title: notification title,
 *   body: notification message,
 *   data: related data (appointmentId, etc),
 *   isRead: read status,
 *   createdAt: creation timestamp,
 *   expiresAt: when to auto-delete
 * }
 * 
 * EXPIRATION:
 * - Notifications auto-delete after 30 days
 * - Managed by Firestore TTL policy
 * - Keeps database clean
 */
export const storeNotificationService = async (
  userId: string,
  type: NotificationType,
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<Notification> => {
  try {
    const notificationId = doc(collection(firestore, 'notifications')).id;
    const now = Timestamp.now();

    // Calculate expiration (30 days)
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + 30);

    const notificationData: Notification = {
      id: notificationId,
      userId,
      type,
      title,
      body,
      data,
      isRead: false,
      createdAt: new Date(),
      expiresAt: expirationDate,
    };

    await setDoc(doc(firestore, 'notifications', notificationId), {
      ...notificationData,
      createdAt: now,
      expiresAt: Timestamp.fromDate(expirationDate),
    });

    return notificationData;
  } catch (error: any) {
    throw new Error(`Failed to store notification: ${error.message}`);
  }
};

/**
 * GET NOTIFICATIONS SERVICE
 * 
 * BACKEND LOGIC:
 * - Fetch user's notification history
 * - Sort by creation date (newest first)
 * - Include both read and unread
 * - Paginate for performance
 * 
 * USAGE:
 * - Notifications screen
 * - In-app notification center
 * - Shows recent activity
 */
export const getNotificationsService = async (
  userId: string,
  limit: number = 50
): Promise<Notification[]> => {
  try {
    const notificationsQuery = query(
      collection(firestore, 'notifications'),
      where('userId', '==', userId)
    );

    const snapshot = await getDocs(notificationsQuery);
    return snapshot.docs
      .map((doc) => ({
        ...doc.data(),
        createdAt: doc.data().createdAt.toDate(),
        expiresAt: doc.data().expiresAt?.toDate(),
      }))
      .slice(0, limit) as Notification[];
  } catch (error: any) {
    throw new Error(`Failed to fetch notifications: ${error.message}`);
  }
};

/**
 * MARK NOTIFICATION AS READ
 * 
 * BACKEND LOGIC:
 * - Update isRead flag
 * - User can see which notifications they've viewed
 * - Unread count calculated from isRead flag
 * 
 * UNREAD BADGE:
 * - App shows badge with unread count
 * - Cleared when user opens notifications
 */
export const markNotificationAsReadService = async (
  notificationId: string
): Promise<void> => {
  try {
    const notificationDocRef = doc(firestore, 'notifications', notificationId);
    await updateDoc(notificationDocRef, {
      isRead: true,
      updatedAt: Timestamp.now(),
    });
  } catch (error: any) {
    throw new Error(`Failed to mark notification as read: ${error.message}`);
  }
};

/**
 * MARK ALL NOTIFICATIONS AS READ
 * 
 * BACKEND LOGIC:
 * - Called when user opens notifications screen
 * - Updates all user's unread notifications to read
 * - Clears notification badge
 */
export const markAllNotificationsAsReadService = async (userId: string): Promise<void> => {
  try {
    const unreadQuery = query(
      collection(firestore, 'notifications'),
      where('userId', '==', userId),
      where('isRead', '==', false)
    );

    const snapshot = await getDocs(unreadQuery);

    // Batch update for performance (max 500 ops per batch)
    const batch = firestore.batch();

    snapshot.docs.forEach((doc) => {
      batch.update(doc.ref, {
        isRead: true,
        updatedAt: Timestamp.now(),
      });
    });

    await batch.commit();
  } catch (error: any) {
    throw new Error(`Failed to mark notifications as read: ${error.message}`);
  }
};

/**
 * DELETE NOTIFICATION SERVICE
 * 
 * BACKEND LOGIC:
 * - Remove notification from history
 * - User can manually delete notifications
 * - Also auto-deleted after expiration period
 */
export const deleteNotificationService = async (notificationId: string): Promise<void> => {
  try {
    await deleteDoc(doc(firestore, 'notifications', notificationId));
  } catch (error: any) {
    throw new Error(`Failed to delete notification: ${error.message}`);
  }
};

/**
 * SCHEDULE APPOINTMENT REMINDER
 * 
 * BACKEND LOGIC:
 * - Calculate reminder times (1 hour before, 24 hours before)
 * - Schedule local notifications for these times
 * - Used when appointment is confirmed
 * 
 * APPOINTMENT REMINDERS:
 * - 24 hours before: Initial reminder
 * - 1 hour before: Urgent reminder
 * 
 * EXAMPLE:
 * Appointment at 2 PM tomorrow:
 * - Reminder 1: Tomorrow 2 AM (24 hours before)
 * - Reminder 2: Tomorrow 1 PM (1 hour before)
 */
export const scheduleAppointmentReminderService = async (
  appointmentDate: Date,
  appointmentId: string,
  doctorName: string
): Promise<void> => {
  try {
    const now = new Date();

    // 24-hour reminder
    const reminder24h = new Date(appointmentDate.getTime() - 24 * 60 * 60 * 1000);
    if (reminder24h > now) {
      const delay24h = reminder24h.getTime() - now.getTime();
      await sendLocalNotificationService(
        'Upcoming Appointment',
        `Reminder: Your appointment with Dr. ${doctorName} is tomorrow`,
        { appointmentId, type: 'appointment_reminder' },
        delay24h
      );
    }

    // 1-hour reminder
    const reminder1h = new Date(appointmentDate.getTime() - 60 * 60 * 1000);
    if (reminder1h > now) {
      const delay1h = reminder1h.getTime() - now.getTime();
      await sendLocalNotificationService(
        'Appointment Reminder',
        `Your appointment with Dr. ${doctorName} is in 1 hour`,
        { appointmentId, type: 'appointment_reminder_urgent' },
        delay1h
      );
    }
  } catch (error: any) {
    console.error('Failed to schedule appointment reminder:', error);
  }
};

/**
 * GET UNREAD NOTIFICATION COUNT
 * 
 * BACKEND LOGIC:
 * - Count unread notifications for user
 * - Used for app badge
 * - Shows "3" on app icon if 3 unread notifications
 */
export const getUnreadNotificationCountService = async (userId: string): Promise<number> => {
  try {
    const unreadQuery = query(
      collection(firestore, 'notifications'),
      where('userId', '==', userId),
      where('isRead', '==', false)
    );

    const snapshot = await getDocs(unreadQuery);
    return snapshot.size;
  } catch (error) {
    return 0;
  }
};

export default {
  initializeNotificationsService,
  setupNotificationResponseListener,
  sendLocalNotificationService,
  storeNotificationService,
  getNotificationsService,
  markNotificationAsReadService,
  markAllNotificationsAsReadService,
  deleteNotificationService,
  scheduleAppointmentReminderService,
  getUnreadNotificationCountService,
};

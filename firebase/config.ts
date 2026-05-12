/**
 * FIREBASE CONFIGURATION AND INITIALIZATION
 * 
 * BACKEND LOGIC EXPLANATION:
 * ===========================
 * Firebase is configured as the backend service provider for:
 * 1. Authentication - Handles user sign up, login, password reset
 * 2. Firestore Database - Real-time NoSQL database for storing app data
 * 3. Storage - Stores user profile images and documents
 * 4. Cloud Messaging - Handles push notifications
 * 
 * WHY THIS ARCHITECTURE:
 * - Firebase provides real-time synchronization (WebSocket-based)
 * - Built-in security rules for data protection
 * - Automatic scaling for millions of concurrent users
 * - Offline support with local caching
 * - SDKs available for all platforms (iOS, Android, Web)
 */

import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import Constants from 'expo-constants';

/**
 * Firebase Configuration
 * These credentials should be stored in your .env.local file
 * and accessed via Constants.expoConfig?.extra
 */
const firebaseConfig = {
  apiKey: Constants.expoConfig?.extra?.firebaseApiKey,
  authDomain: Constants.expoConfig?.extra?.firebaseAuthDomain,
  projectId: Constants.expoConfig?.extra?.firebaseProjectId,
  storageBucket: Constants.expoConfig?.extra?.firebaseStorageBucket,
  messagingSenderId: Constants.expoConfig?.extra?.firebaseMessagingSenderId,
  appId: Constants.expoConfig?.extra?.firebaseAppId,
};

/**
 * Initialize Firebase Application
 * This creates a Firebase app instance that will be used throughout the application
 */
const app = initializeApp(firebaseConfig);

/**
 * Firebase Authentication Instance
 * BACKEND LOGIC:
 * - Uses Firebase Auth SDK for secure authentication
 * - Supports multiple auth methods: Email/Password, Google Sign-In, Apple Sign-In
 * - Handles JWT token generation automatically
 * - Provides persistent session management
 * 
 * SECURITY:
 * - All passwords are hashed using bcrypt before storage
 * - Auth tokens are signed with Firebase secret keys
 * - Supports two-factor authentication (2FA)
 * - Rate limiting on login attempts to prevent brute force attacks
 */
export const auth = getAuth(app);

/**
 * Enable Auth State Persistence
 * BACKEND LOGIC:
 * - When user logs in successfully, Firebase automatically creates an ID token
 * - This token is stored securely in the device
 * - On app restart, the user is automatically logged back in
 * - No need to login again unless explicitly signing out
 * 
 * SECURITY CONSIDERATIONS:
 * - For sensitive data access, ID token can be refreshed at any time
 * - Tokens expire after 1 hour (can be configured)
 * - Refresh tokens stored separately for token renewal
 */
if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence);
}

/**
 * Firestore Database Instance
 * BACKEND LOGIC:
 * - Real-time NoSQL document database
 * - Organizes data in collections and documents
 * - Each collection contains multiple documents
 * - Each document contains fields with typed values
 * 
 * DATABASE STRUCTURE:
 * - users/ - Contains user profiles (patients, doctors, admins)
 * - doctors/ - Detailed doctor information and availability
 * - appointments/ - Booking records with status tracking
 * - hospitals/ - Hospital information and departments
 * - chats/ - Chat conversations and messages
 * - notifications/ - Push notification records
 * - reviews/ - Doctor and hospital reviews
 * - payments/ - Payment transactions
 * 
 * REAL-TIME SYNCHRONIZATION:
 * - WebSocket connection maintains live data sync
 * - When data changes, all connected clients receive updates automatically
 * - Perfect for live appointment slots, chat messages, notifications
 * 
 * OFFLINE SUPPORT:
 * - IndexedDB persistence enabled for offline access
 * - Changes made offline are automatically synced when connection restored
 * - Prevents data loss even if app crashes
 */
export const firestore = getFirestore(app);

/**
 * Enable Offline Persistence for Firestore
 * BACKEND LOGIC:
 * - Enables local caching using IndexedDB on web
 * - On mobile (React Native), persistence is enabled by default
 * - Allows queries and reads to work offline
 * - Queued writes are synced when connection restored
 */
enableIndexedDbPersistence(firestore).catch((err) => {
  // Persistence already enabled or not available
  console.log('Firestore persistence:', err.code);
});

/**
 * Firebase Storage Instance
 * BACKEND LOGIC:
 * - Cloud storage for user images, documents, and files
 * - Stores files in Google Cloud Storage buckets
 * - Provides URL for direct file access
 * - Supports image optimization and resizing through Firebase extensions
 * 
 * SECURITY:
 * - Files only accessible by authenticated users
 * - Storage rules define who can upload/download
 * - Prevents unauthorized access to sensitive documents
 */
export const storage = getStorage(app);

export default app;

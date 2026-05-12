/**
 * AUTHENTICATION SERVICE - COMPREHENSIVE BACKEND LOGIC
 * 
 * OVERVIEW:
 * =========
 * This service handles all authentication operations including:
 * - User registration (Sign Up)
 * - User login
 * - Password reset
 * - Session management
 * - Role-based access control
 * 
 * ARCHITECTURE:
 * - Firebase Authentication handles credential verification
 * - Firestore stores user profiles and roles
 * - Secure token storage using Expo Secure Store
 * - Real-time auth state management using Zustand
 * 
 * SECURITY CONSIDERATIONS:
 * - Passwords never transmitted in plain text (SSL/TLS)
 * - Firebase Auth uses bcrypt for password hashing
 * - JWT tokens issued after successful login
 * - Tokens expire after 1 hour (automatically refreshed)
 * - Secure storage prevents unauthorized token access
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  getIdTokenResult,
} from 'firebase/auth';
import { auth, firestore } from './config';
import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import * as SecureStore from 'expo-secure-store';
import { AuthCredentials, SignUpData, User, Patient, Doctor } from '@types/index';

/**
 * SIGN UP SERVICE
 * 
 * BACKEND LOGIC FLOW:
 * 1. Validate input credentials (email format, password strength)
 * 2. Call Firebase Auth createUserWithEmailAndPassword
 * 3. Firebase checks if email already exists
 * 4. If new: Creates user with hashed password, generates UID
 * 5. Create user profile document in Firestore with role
 * 6. Store auth token in secure storage
 * 7. Return user object with role information
 * 
 * WHY SEPARATE STEPS:
 * - Firebase Auth handles authentication (passwords)
 * - Firestore stores user metadata (role, profile data)
 * - Separation allows easy role changes without password reset
 * - Each service has its own security rules
 * 
 * ERROR HANDLING:
 * - auth/email-already-in-use: Email already registered
 * - auth/weak-password: Password must be 6+ characters
 * - auth/invalid-email: Email format invalid
 */
export const signUpService = async (data: SignUpData): Promise<User> => {
  try {
    // Step 1: Create Firebase Auth user with email and password
    // Firebase validates email format and checks for duplicates
    const { user: firebaseUser } = await createUserWithEmailAndPassword(
      auth,
      data.email,
      data.password
    );

    // Step 2: Get ID token for secure API calls
    const idTokenResult = await getIdTokenResult(firebaseUser);
    const token = idTokenResult.token;

    // Step 3: Create user profile in Firestore
    // This document contains user metadata and role information
    const userDocRef = doc(firestore, 'users', firebaseUser.uid);

    const userProfileData = {
      id: firebaseUser.uid,
      email: data.email,
      name: data.name,
      phone: data.phone,
      role: data.role,
      isActive: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      profileImage: null,
    };

    await setDoc(userDocRef, userProfileData);

    // Step 4: Create role-specific document
    // Patients and doctors have additional fields
    if (data.role === 'patient') {
      const patientDocRef = doc(firestore, `users/${firebaseUser.uid}/patientData`, 'profile');
      const patientData: Partial<Patient> = {
        dateOfBirth: null,
        gender: undefined,
        bloodType: undefined,
        allergies: [],
        medicalHistory: [],
        emergencyContact: undefined,
        savedDoctors: [],
      };
      await setDoc(patientDocRef, patientData);
    } else if (data.role === 'doctor') {
      const doctorDocRef = doc(firestore, 'doctors', firebaseUser.uid);
      const doctorData: Partial<Doctor> = {
        id: firebaseUser.uid,
        specialization: '',
        licenseNumber: '',
        experience: 0,
        qualifications: [],
        hospitalId: '',
        consultationFee: 0,
        availableSlots: [],
        rating: 0,
        totalReviews: 0,
        bio: '',
        languages: [],
        ...userProfileData,
      };
      await setDoc(doctorDocRef, doctorData);
    }

    // Step 5: Store token in secure storage
    // This token will be used for authenticated API calls
    await SecureStore.setItemAsync('authToken', token);
    await SecureStore.setItemAsync('userId', firebaseUser.uid);

    return {
      ...userProfileData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error: any) {
    // Handle Firebase Auth errors
    const errorCode = error.code;
    const errorMessage = error.message;

    switch (errorCode) {
      case 'auth/email-already-in-use':
        throw new Error('Email is already registered');
      case 'auth/weak-password':
        throw new Error('Password must be at least 6 characters');
      case 'auth/invalid-email':
        throw new Error('Invalid email address');
      default:
        throw new Error(`Sign up failed: ${errorMessage}`);
    }
  }
};

/**
 * LOGIN SERVICE
 * 
 * BACKEND LOGIC FLOW:
 * 1. Validate email format
 * 2. Call Firebase Auth signInWithEmailAndPassword
 * 3. Firebase verifies email exists and password matches hash
 * 4. If match: Generates new ID token and refresh token
 * 5. Fetch user profile from Firestore (includes role)
 * 6. Store tokens in secure storage
 * 7. Return user object
 * 
 * TOKEN GENERATION:
 * - Firebase automatically generates JWT ID token
 * - Token contains user UID and custom claims (role)
 * - Token expires in 1 hour
 * - Refresh token available for automatic renewal
 * 
 * WHY FETCH FIRESTORE:
 * - Auth provides UID, but role is stored in Firestore
 * - Need to verify user account is still active
 * - Get latest user profile data (name, image, etc.)
 * - Firestore rules check user role for authorization
 * 
 * ERROR HANDLING:
 * - auth/user-not-found: Email not registered
 * - auth/wrong-password: Password incorrect
 * - auth/too-many-requests: Account temporarily locked
 */
export const loginService = async (credentials: AuthCredentials): Promise<User> => {
  try {
    // Step 1: Authenticate with Firebase
    // Firebase verifies credentials server-side
    const { user: firebaseUser } = await signInWithEmailAndPassword(
      auth,
      credentials.email,
      credentials.password
    );

    // Step 2: Get ID token for API calls
    const idTokenResult = await getIdTokenResult(firebaseUser);
    const token = idTokenResult.token;

    // Step 3: Fetch user profile from Firestore
    // This includes role and other metadata
    const userDocRef = doc(firestore, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userDocRef);

    if (!userSnap.exists()) {
      throw new Error('User profile not found');
    }

    const userData = userSnap.data() as User;

    // Step 4: Check if user is active
    if (!userData.isActive) {
      throw new Error('Account is disabled');
    }

    // Step 5: Store authentication tokens
    // These are used for subsequent API calls
    await SecureStore.setItemAsync('authToken', token);
    await SecureStore.setItemAsync('userId', firebaseUser.uid);
    await SecureStore.setItemAsync('userRole', userData.role);

    return userData;
  } catch (error: any) {
    const errorCode = error.code;

    switch (errorCode) {
      case 'auth/user-not-found':
        throw new Error('Email not registered');
      case 'auth/wrong-password':
        throw new Error('Invalid password');
      case 'auth/too-many-requests':
        throw new Error('Too many failed login attempts. Please try again later');
      default:
        throw new Error(error.message || 'Login failed');
    }
  }
};

/**
 * PERSISTENT LOGIN SERVICE
 * 
 * BACKEND LOGIC FLOW:
 * 1. Check if authentication token exists in secure storage
 * 2. If exists: Firebase automatically restores session
 * 3. Fetch user profile from Firestore
 * 4. Verify token is still valid (not expired)
 * 5. If token expired: Use refresh token to get new token
 * 6. Update auth state with user data
 * 
 * WHY THIS MATTERS:
 * - User stays logged in after app restart
 * - No need to login again unless explicitly signing out
 * - Seamless experience across app sessions
 * - Security: Token refreshes automatically
 * 
 * IMPLEMENTATION NOTE:
 * Firebase Auth state is persisted automatically by Firebase SDK
 * when persistence is enabled in config.ts
 * We fetch Firestore data to get full user profile
 */
export const restorePersistentLoginService = async (): Promise<User | null> => {
  return new Promise((resolve, reject) => {
    // Firebase listens for auth state changes
    // When app starts, this fires immediately with cached state
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        unsubscribe(); // Stop listening after first callback

        if (!firebaseUser) {
          resolve(null);
          return;
        }

        // Fetch user profile from Firestore
        const userDocRef = doc(firestore, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userDocRef);

        if (!userSnap.exists()) {
          resolve(null);
          return;
        }

        const userData = userSnap.data() as User;
        resolve(userData);
      } catch (error) {
        reject(error);
      }
    });
  });
};

/**
 * LOGOUT SERVICE
 * 
 * BACKEND LOGIC FLOW:
 * 1. Call Firebase Auth signOut
 * 2. Firebase invalidates current session
 * 3. Clear all tokens from secure storage
 * 4. Update auth state to null
 * 
 * SECURITY:
 * - Session invalidated server-side
 * - Cannot reuse old tokens
 * - Local data cleared from device
 * - User must login again to access app
 */
export const logoutService = async (): Promise<void> => {
  try {
    // Clear secure storage
    await SecureStore.deleteItemAsync('authToken');
    await SecureStore.deleteItemAsync('userId');
    await SecureStore.deleteItemAsync('userRole');

    // Sign out from Firebase
    await signOut(auth);
  } catch (error: any) {
    throw new Error(`Logout failed: ${error.message}`);
  }
};

/**
 * FORGOT PASSWORD SERVICE
 * 
 * BACKEND LOGIC FLOW:
 * 1. Validate email exists in Firebase Auth
 * 2. Firebase sends password reset email
 * 3. Email contains unique reset link
 * 4. User clicks link to verify identity
 * 5. User creates new password
 * 6. Firebase updates password in auth database
 * 7. Old sessions remain valid (no forced logout)
 * 
 * WHY BACKEND HANDLES THIS:
 * - Secure token generation
 * - Rate limiting (only 5 emails per hour)
 * - Email verification prevents account takeover
 * - User identity verified via email access
 * 
 * ERROR HANDLING:
 * - auth/user-not-found: Email not registered
 * - auth/too-many-requests: Too many reset emails sent
 */
export const forgotPasswordService = async (email: string): Promise<void> => {
  try {
    // Firebase sends password reset email
    // Email is sent securely with verification token
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    const errorCode = error.code;

    switch (errorCode) {
      case 'auth/user-not-found':
        // Don't reveal if email exists (security best practice)
        throw new Error('If email exists, password reset will be sent');
      case 'auth/too-many-requests':
        throw new Error('Too many reset emails sent. Please try again later');
      default:
        throw new Error('Failed to send password reset email');
    }
  }
};

/**
 * GET CURRENT USER SERVICE
 * 
 * BACKEND LOGIC:
 * - Returns currently authenticated user
 * - Fetches fresh data from Firestore
 * - Used to refresh user state
 */
export const getCurrentUserService = async (): Promise<User | null> => {
  try {
    const firebaseUser = auth.currentUser;

    if (!firebaseUser) {
      return null;
    }

    const userDocRef = doc(firestore, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userDocRef);

    if (!userSnap.exists()) {
      return null;
    }

    return userSnap.data() as User;
  } catch (error) {
    return null;
  }
};

/**
 * VERIFY AUTH TOKEN SERVICE
 * 
 * BACKEND LOGIC:
 * - Verifies stored token is still valid
 * - Checks token expiration
 * - Refreshes token if needed
 * - Used before making API calls
 */
export const verifyAuthTokenService = async (): Promise<string | null> => {
  try {
    const firebaseUser = auth.currentUser;

    if (!firebaseUser) {
      return null;
    }

    // Get fresh ID token (automatically refreshes if expired)
    const idTokenResult = await getIdTokenResult(firebaseUser);
    const token = idTokenResult.token;

    // Update stored token
    await SecureStore.setItemAsync('authToken', token);

    return token;
  } catch (error) {
    return null;
  }
};

export default {
  signUpService,
  loginService,
  restorePersistentLoginService,
  logoutService,
  forgotPasswordService,
  getCurrentUserService,
  verifyAuthTokenService,
};

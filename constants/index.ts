/**
 * APPLICATION CONSTANTS
 * 
 * Centralized configuration values
 * Easy to update globally without code changes
 */

// ============================================================================
// COLOR PALETTE - DESIGN SYSTEM
// ============================================================================
export const COLORS = {
  // Primary Colors
  primary: '#2563EB',
  primaryLight: '#3B82F6',
  primaryDark: '#1E40AF',

  // Secondary Colors
  secondary: '#14B8A6',
  secondaryLight: '#2DD4BF',
  secondaryDark: '#0D9488',

  // Accent Colors
  accent: '#F59E0B',
  accentLight: '#FBBF24',
  accentDark: '#D97706',

  // Status Colors
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#3B82F6',

  // Neutral Colors
  black: '#000000',
  white: '#FFFFFF',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Background Colors
  background: '#F8FAFC',
  backgroundDark: '#0F172A',
  surface: '#FFFFFF',
  surfaceDark: '#1E293B',

  // Semi-transparent
  overlay: 'rgba(0, 0, 0, 0.5)',
  overlayLight: 'rgba(0, 0, 0, 0.1)',
};

// ============================================================================
// TYPOGRAPHY - FONT SYSTEM
// ============================================================================
export const TYPOGRAPHY = {
  // Font Families
  heading: 'Poppins-Bold',
  headingSemibold: 'Poppins-SemiBold',
  bodyFont: 'Inter-Regular',
  button: 'Poppins-Medium',

  // Font Sizes (in pixels)
  h1: 32,
  h2: 28,
  h3: 24,
  h4: 20,
  h5: 18,
  h6: 16,
  body: 16,
  bodySmall: 14,
  bodyXSmall: 12,
  caption: 12,
  captionSmall: 10,

  // Line Heights
  lineHeightTight: 1.2,
  lineHeightNormal: 1.5,
  lineHeightRelaxed: 1.75,
  lineHeightLoose: 2,

  // Font Weights
  light: '300',
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

// ============================================================================
// SPACING - LAYOUT SYSTEM
// ============================================================================
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

// ============================================================================
// BORDER RADIUS - CORNER ROUNDING
// ============================================================================
export const BORDER_RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

// ============================================================================
// SHADOWS - ELEVATION SYSTEM
// ============================================================================
export const SHADOWS = {
  none: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 12,
  },
};

// ============================================================================
// ANIMATIONS - TIMING & EASING
// ============================================================================
export const ANIMATIONS = {
  // Duration (milliseconds)
  fast: 200,
  normal: 300,
  slow: 500,
  verySlow: 1000,

  // Easing functions (for Reanimated)
  easeOut: 'ease-out',
  easeIn: 'ease-in',
  easeInOut: 'ease-in-out',
  linear: 'linear',
};

// ============================================================================
// API ENDPOINTS
// ============================================================================
export const API_ENDPOINTS = {
  base: 'https://api.hospitalscheduler.com',
  auth: '/auth',
  appointments: '/appointments',
  doctors: '/doctors',
  hospitals: '/hospitals',
  payments: '/payments',
  chat: '/chat',
  notifications: '/notifications',
};

// ============================================================================
// FIRESTORE COLLECTIONS
// ============================================================================
export const FIRESTORE_COLLECTIONS = {
  users: 'users',
  doctors: 'doctors',
  appointments: 'appointments',
  hospitals: 'hospitals',
  chats: 'chats',
  notifications: 'notifications',
  reviews: 'reviews',
  payments: 'payments',
  categories: 'doctorCategories',
};

// ============================================================================
// VALIDATION RULES
// ============================================================================
export const VALIDATION = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/,
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d\@\$\!\%\*\?\&]{8,}$/,
  pinCode: /^[0-9]{6}$/,
};

// ============================================================================
// APPOINTMENT SETTINGS
// ============================================================================
export const APPOINTMENT_SETTINGS = {
  slotDuration: 30, // minutes
  minAdvanceBooking: 24, // hours
  maxAdvanceBooking: 90, // days
  cancellationFee: 0.1, // 10% of consultation fee
  cancellationDeadline: 24, // hours before appointment
  maxReschedules: 3, // per appointment
};

// ============================================================================
// PAGINATION
// ============================================================================
export const PAGINATION = {
  defaultPageSize: 20,
  appointmentsPageSize: 15,
  doctorsPageSize: 10,
  messagesPageSize: 50,
  notificationsPageSize: 30,
};

// ============================================================================
// CACHE SETTINGS
// ============================================================================
export const CACHE = {
  doctorsExpiry: 60 * 60 * 1000, // 1 hour
  appointmentsExpiry: 30 * 60 * 1000, // 30 minutes
  userExpiry: 60 * 60 * 1000, // 1 hour
  chatsExpiry: 15 * 60 * 1000, // 15 minutes
};

// ============================================================================
// USER ROLES
// ============================================================================
export const USER_ROLES = {
  patient: 'patient',
  doctor: 'doctor',
  admin: 'admin',
};

// ============================================================================
// APPOINTMENT STATUS
// ============================================================================
export const APPOINTMENT_STATUS = {
  scheduled: 'scheduled',
  confirmed: 'confirmed',
  inProgress: 'in-progress',
  completed: 'completed',
  cancelled: 'cancelled',
  noShow: 'no-show',
};

// ============================================================================
// MESSAGE STATUS
// ============================================================================
export const MESSAGE_STATUS = {
  sending: 'sending',
  sent: 'sent',
  delivered: 'delivered',
  read: 'read',
};

// ============================================================================
// NOTIFICATION TYPES
// ============================================================================
export const NOTIFICATION_TYPES = {
  appointmentConfirmed: 'appointment_confirmed',
  appointmentReminder: 'appointment_reminder',
  appointmentCancelled: 'appointment_cancelled',
  appointmentRescheduled: 'appointment_rescheduled',
  newMessage: 'new_message',
  doctorUpdate: 'doctor_update',
  paymentConfirmation: 'payment_confirmation',
  systemMessage: 'system_message',
};

// ============================================================================
// CONSULTATION TYPES
// ============================================================================
export const CONSULTATION_TYPES = {
  inPerson: 'in-person',
  videoCall: 'video-call',
};

// ============================================================================
// PAYMENT METHODS
// ============================================================================
export const PAYMENT_METHODS = {
  creditCard: 'credit_card',
  debitCard: 'debit_card',
  upi: 'upi',
  wallet: 'wallet',
};

// ============================================================================
// DOCTOR SPECIALIZATIONS
// ============================================================================
export const SPECIALIZATIONS = [
  'General Practitioner',
  'Cardiologist',
  'Dermatologist',
  'Neurologist',
  'Orthopedic',
  'Pediatrician',
  'Psychiatrist',
  'Ophthalmologist',
  'Dentist',
  'ENT Specialist',
  'Gynecologist',
  'Urologist',
  'Gastroenterologist',
  'Pulmonologist',
  'Rheumatologist',
  'Oncologist',
  'Anesthesiologist',
];

// ============================================================================
// DOCTOR CATEGORIES
// ============================================================================
export const DOCTOR_CATEGORIES = [
  {
    id: '1',
    name: 'General',
    icon: '👨‍⚕️',
    description: 'General Practitioners',
  },
  {
    id: '2',
    name: 'Heart',
    icon: '❤️',
    description: 'Cardiologists',
  },
  {
    id: '3',
    name: 'Brain',
    icon: '🧠',
    description: 'Neurologists',
  },
  {
    id: '4',
    name: 'Skin',
    icon: '✨',
    description: 'Dermatologists',
  },
  {
    id: '5',
    name: 'Bones',
    icon: '🦴',
    description: 'Orthopedic Specialists',
  },
  {
    id: '6',
    name: 'Kids',
    icon: '👶',
    description: 'Pediatricians',
  },
];

// ============================================================================
// DUMMY DATA FOR TESTING
// ============================================================================
export const DUMMY_HOSPITALS = [
  {
    id: '1',
    name: 'City Medical Center',
    address: '123 Main St',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    phone: '+1-212-555-0100',
    email: 'info@citymca.com',
    latitude: 40.7128,
    longitude: -74.0060,
    rating: 4.8,
    departments: ['Cardiology', 'Neurology', 'Orthopedics'],
  },
  {
    id: '2',
    name: 'Metro Hospital',
    address: '456 Park Ave',
    city: 'New York',
    state: 'NY',
    zipCode: '10022',
    phone: '+1-212-555-0200',
    email: 'contact@metrohospital.com',
    latitude: 40.7580,
    longitude: -73.9855,
    rating: 4.6,
    departments: ['General', 'Surgery', 'Pediatrics'],
  },
];

// ============================================================================
// ERROR MESSAGES
// ============================================================================
export const ERROR_MESSAGES = {
  networkError: 'Network connection failed. Please check your internet.',
  serverError: 'Server error. Please try again later.',
  unauthorizedError: 'Unauthorized access. Please login again.',
  notFoundError: 'Resource not found.',
  validationError: 'Please check your input and try again.',
  timeoutError: 'Request timeout. Please try again.',
  slotUnavailable: 'This time slot is no longer available.',
  doubleBooking: 'This time slot has been booked by another patient.',
  appointmentPast: 'Cannot modify past appointments.',
};

// ============================================================================
// SUCCESS MESSAGES
// ============================================================================
export const SUCCESS_MESSAGES = {
  loginSuccess: 'Login successful!',
  signupSuccess: 'Account created successfully!',
  appointmentBooked: 'Appointment booked successfully!',
  appointmentCancelled: 'Appointment cancelled.',
  appointmentRescheduled: 'Appointment rescheduled successfully!',
  profileUpdated: 'Profile updated successfully!',
  messageSent: 'Message sent!',
  paymentSuccess: 'Payment successful!',
};

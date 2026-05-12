/**
 * COMPREHENSIVE TYPESCRIPT TYPES FOR HOSPITAL SCHEDULER APP
 * 
 * This file contains all TypeScript interfaces and types used throughout the application.
 * These types ensure type safety, better IDE autocomplete, and easier refactoring.
 */

// ============================================================================
// AUTH SYSTEM TYPES
// ============================================================================

export type UserRole = 'patient' | 'doctor' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  profileImage?: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface Patient extends User {
  role: 'patient';
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  bloodType?: string;
  allergies?: string[];
  medicalHistory?: string[];
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  savedDoctors: string[]; // Doctor IDs
}

export interface Doctor extends User {
  role: 'doctor';
  specialization: string;
  licenseNumber: string;
  experience: number; // years
  qualifications: string[];
  hospitalId: string;
  consultationFee: number;
  availableSlots: TimeSlot[];
  rating: number; // 0-5
  totalReviews: number;
  bio?: string;
  languages: string[];
}

export interface Admin extends User {
  role: 'admin';
  permissions: string[];
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface SignUpData extends AuthCredentials {
  name: string;
  phone: string;
  role: UserRole;
}

// ============================================================================
// APPOINTMENT SYSTEM TYPES
// ============================================================================

export type AppointmentStatus =
  | 'scheduled'
  | 'confirmed'
  | 'in-progress'
  | 'completed'
  | 'cancelled'
  | 'no-show';

export interface TimeSlot {
  id: string;
  doctorId: string;
  startTime: Date;
  endTime: Date;
  isAvailable: boolean;
  appointmentId?: string; // If booked
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  hospitalId: string;
  appointmentDate: Date;
  timeSlot: TimeSlot;
  status: AppointmentStatus;
  consultationType: 'in-person' | 'video-call';
  reason: string;
  notes?: string;
  prescriptions?: Prescription[];
  createdAt: Date;
  updatedAt: Date;
  cancelledAt?: Date;
  cancelReason?: string;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  issuedBy: string; // Doctor ID
  issuedDate: Date;
}

export interface AppointmentFilter {
  status?: AppointmentStatus;
  startDate?: Date;
  endDate?: Date;
  doctorId?: string;
  hospitalId?: string;
}

// ============================================================================
// DOCTOR & HOSPITAL TYPES
// ============================================================================

export interface Hospital {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
  email: string;
  latitude: number;
  longitude: number;
  rating: number;
  image?: string;
  departments: string[];
  facilities: string[];
  operatingHours: {
    monday: { open: string; close: string };
    tuesday: { open: string; close: string };
    wednesday: { open: string; close: string };
    thursday: { open: string; close: string };
    friday: { open: string; close: string };
    saturday: { open: string; close: string };
    sunday: { open: string; close: string };
  };
}

export interface Review {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  rating: number; // 1-5
  title: string;
  comment: string;
  tags: string[];
  createdAt: Date;
  helpfulCount: number;
}

export interface DoctorCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  doctors: string[]; // Doctor IDs
}

// ============================================================================
// CHAT SYSTEM TYPES
// ============================================================================

export type MessageType = 'text' | 'image' | 'document';
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderImage?: string;
  content: string;
  type: MessageType;
  mediaUrl?: string;
  mediaType?: string;
  status: MessageStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Chat {
  id: string;
  participantIds: string[]; // [patientId, doctorId]
  patientId: string;
  doctorId: string;
  lastMessage?: Message;
  lastMessageTime?: Date;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TypingIndicator {
  chatId: string;
  userId: string;
  isTyping: boolean;
  timestamp: Date;
}

// ============================================================================
// NOTIFICATION TYPES
// ============================================================================

export type NotificationType =
  | 'appointment_confirmed'
  | 'appointment_reminder'
  | 'appointment_cancelled'
  | 'appointment_rescheduled'
  | 'new_message'
  | 'doctor_update'
  | 'payment_confirmation'
  | 'system_message';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: Date;
  expiresAt?: Date;
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  data: {
    type: NotificationType;
    appointmentId?: string;
    chatId?: string;
    userId?: string;
  };
  sound: 'default';
}

// ============================================================================
// PAYMENT TYPES
// ============================================================================

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';

export interface Payment {
  id: string;
  appointmentId: string;
  patientId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: 'credit_card' | 'debit_card' | 'upi' | 'wallet';
  transactionId?: string;
  receiptUrl?: string;
  createdAt: Date;
  updatedAt: Date;
  failureReason?: string;
}

export interface PaymentMethod {
  id: string;
  userId: string;
  type: 'credit_card' | 'debit_card' | 'upi';
  lastFour: string;
  expiryDate?: string;
  isDefault: boolean;
}

// ============================================================================
// ANALYTICS & ADMIN TYPES
// ============================================================================

export interface DoctorAnalytics {
  doctorId: string;
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  averageRating: number;
  totalEarnings: number;
  appointmentsThisMonth: number;
}

export interface HospitalAnalytics {
  hospitalId: string;
  totalAppointments: number;
  totalDoctors: number;
  totalPatients: number;
  totalRevenue: number;
  averageRating: number;
  appointmentsThisMonth: number;
}

export interface AdminDashboardData {
  totalUsers: number;
  totalDoctors: number;
  totalPatients: number;
  totalAppointments: number;
  totalRevenue: number;
  recentAppointments: Appointment[];
  topDoctors: Doctor[];
  topHospitals: Hospital[];
}

// ============================================================================
// FORM VALIDATION TYPES
// ============================================================================

export interface FormError {
  field: string;
  message: string;
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: FormError[];
  statusCode: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

// ============================================================================
// UI STATE TYPES
// ============================================================================

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface UIState {
  isLoading: boolean;
  error: string | null;
  success: string | null;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

// ============================================================================
// SEARCH & FILTER TYPES
// ============================================================================

export interface DoctorSearchParams {
  query?: string;
  specialization?: string;
  hospitalId?: string;
  minRating?: number;
  maxFee?: number;
  availableToday?: boolean;
  latitude?: number;
  longitude?: number;
  distance?: number; // in km
}

export interface SearchResult {
  doctors: Doctor[];
  hospitals: Hospital[];
  categories: DoctorCategory[];
}

// ============================================================================
// LOCAL STORAGE & CACHE TYPES
// ============================================================================

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresIn: number;
}

export interface SecureStoreData {
  accessToken?: string;
  refreshToken?: string;
  userId?: string;
}

export type UserRole = 'patient' | 'doctor' | 'admin' | 'superadmin';

export type AppointmentStatus = 'pending' | 'confirmed' | 'rejected' | 'completed' | 'cancelled';

export type ReviewStatus = 'pending_review' | 'reviewed' | 'archived';

export interface AppUser {
  id: string;
  email: string | null;
  full_name: string;
  role: UserRole;
  phone?: string | null;
  avatar_url?: string | null;
  medical_history?: Record<string, unknown> | null;
  is_active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  last_sign_in_at?: string | null;
}

export interface Hospital {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  description?: string | null;
  logo_url?: string | null;
  image_url?: string | null;
  phone?: string | null;
  email?: string | null;
  departments?: string[] | null;
  facilities?: string[] | null;
  operating_hours?: string | null;
  status?: string | null;
  is_published?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  specialties?: string[] | null;
  doctor_count?: number | null;
  disease_count?: number | null;
}

export interface DoctorSchedule {
  id: string;
  doctor_id: string;
  consultation_days: string[];
  consultation_time: string;
  slot_minutes?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DoctorProfile {
  id: string;
  user_id: string;
  hospital_id: string;
  specialization: string;
  experience_years: number;
  qualifications: string[];
  consultation_fee: number;
  rating: number;
  review_count: number;
  doctor_name?: string | null;
  bio?: string | null;
  languages?: string[] | null;
  department?: string | null;
  profile_photo_url?: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  hospital_name?: string | null;
  hospital_city?: string | null;
  hospital?: Pick<Hospital, 'id' | 'name' | 'city' | 'address'> | null;
  user?: (Pick<AppUser, 'id' | 'full_name' | 'avatar_url'> & { email?: string | null; phone?: string | null }) | null;
  schedule?: DoctorSchedule | null;
  consultation_days?: string[] | null;
  consultation_time?: string | null;
}

export interface AvailabilityWindow {
  id: string;
  doctor_id: string;
  starts_at: string;
  ends_at: string;
  is_available: boolean;
  created_at?: string | null;
}

export interface TimeSlot {
  starts_at: string;
  ends_at: string;
  label: string;
  available: boolean;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes?: string | null;
  payment_status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  doctor?: DoctorProfile | null;
  patient?: (Pick<AppUser, 'id' | 'full_name' | 'avatar_url'> & { email?: string | null; phone?: string | null }) | null;
}

export interface DiseaseCategory {
  id: string;
  name: string;
  description?: string | null;
  created_at?: string | null;
}

export interface Disease {
  id: string;
  category_id?: string | null;
  name: string;
  disease_name?: string | null;
  category?: string | null;
  description?: string | null;
  overview?: string | null;
  symptoms: string[];
  causes?: string | null;
  prevention?: string | null;
  treatments?: string | null;
  risk_factors?: string | null;
  body_system?: string | null;
  severity?: string | null;
  icd10_code?: string | null;
  recommended_specialization?: string | null;
  source?: string | null;
  last_reviewed_at?: string | null;
  review_status?: ReviewStatus | string | null;
  created_at?: string | null;
  updated_at?: string | null;
  category_ref?: Pick<DiseaseCategory, 'id' | 'name'> | null;
  hospitals?: Pick<Hospital, 'id' | 'name' | 'city'>[] | null;
  doctors?: Pick<DoctorProfile, 'id' | 'doctor_name' | 'specialization' | 'rating' | 'consultation_fee'>[] | null;
}

export interface Chat {
  id: string;
  patient_id: string;
  doctor_id: string;
  created_at?: string | null;
  patient?: Pick<AppUser, 'id' | 'full_name' | 'email' | 'avatar_url'> | null;
  doctor?: DoctorProfile | null;
  last_message?: ChatMessage | null;
  unread_count?: number;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  image_url?: string | null;
  is_read: boolean;
  created_at: string;
  sender?: Pick<AppUser, 'id' | 'full_name' | 'avatar_url'> | null;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id?: string | null;
  actor_role?: UserRole | null;
  action: string;
  entity_type?: string | null;
  entity_id?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  user?: (Pick<AppUser, 'full_name' | 'role'> & { email?: string | null }) | null;
}

export interface AdminDashboard {
  totalPatients: number;
  totalDoctors: number;
  totalHospitals: number;
  totalDiseases: number;
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  totalConversations: number;
  recentUsers: AppUser[];
  recentActivity: ActivityLog[];
}

export interface DoctorDashboard {
  totalPatients: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  unreadMessages: number;
  upcomingAppointments: Appointment[];
  recentMessages: ChatMessage[];
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

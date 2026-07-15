export type UserRole = 'patient' | 'doctor' | 'admin' | 'superadmin';

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type DoctorRequestStatus = 'pending' | 'sent' | 'answered';
export type TicketStatus = 'open' | 'answered' | 'closed';

export interface AppUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string | null;
  created_at?: string;
  last_sign_in_at?: string | null;
}

export interface UserActivity {
  id: string;
  user_id: string | null;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
  users?: Pick<AppUser, 'full_name' | 'email' | 'role'> | Pick<AppUser, 'full_name' | 'email' | 'role'>[] | null;
}

export interface DoctorProfile {
  id: string;
  user_id: string;
  hospital_id: string;
  specialization: string;
  experience_years: number;
  consultation_fee: number;
  rating: number;
  qualifications: string[];
  review_count: number;
  doctor_name?: string | null;
  hospital_name?: string | null;
  consultation_days?: string[] | null;
  consultation_time?: string | null;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes?: string | null;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  image_url?: string | null;
  is_read: boolean;
  created_at: string;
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

export interface DoctorRequest {
  id: string;
  user_id: string;
  doctor_id: string;
  question: string;
  answer?: string | null;
  status: DoctorRequestStatus;
  rating?: number | null;
  created_at: string;
  answered_at?: string | null;
  users?: Pick<AppUser, 'full_name' | 'email'> | null;
  doctors?: Pick<DoctorProfile, 'doctor_name' | 'specialization'> | null;
}

export interface DiseaseCategory {
  id: string;
  name: string;
  description?: string | null;
}

export interface Disease {
  id: number;
  category: string | null;
  disease_name: string | null;
  symptoms: string | null;
  causes: string | null;
  prevention: string | null;
  treatments: string | null;
  risk_factors: string | null;
  body_system: string | null;
  severity: string | null;
  icd10_code: string | null;
  created_at?: string | null;
}

export interface HelpTicket {
  id: string;
  user_id: string;
  subject: string;
  message: string;
  answer?: string | null;
  status: TicketStatus;
  created_at: string;
  answered_at?: string | null;
  users?: Pick<AppUser, 'full_name' | 'email' | 'role'> | null;
}

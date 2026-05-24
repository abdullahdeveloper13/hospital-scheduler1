export type UserRole = 'patient' | 'doctor' | 'admin' | 'superadmin';

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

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
  user_id: string;
  action: 'signed_in' | 'signed_out' | 'signed_up' | 'admin_created' | string;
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

import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { isSupabaseConfigured, supabase, supabaseConfigError } from '@supabase/client';
import type { AppUser, UserRole } from '@app-types/domain';

export interface PatientSignUpInput {
  email: string;
  password: string;
  fullName: string;
}

export interface DoctorSignUpInput extends PatientSignUpInput {
  specialization: string;
  experienceYears: number;
  hospitalName: string;
  hospitalCity?: string;
  qualifications: string[];
  consultationFee: number;
  consultationDays: string[];
  consultationTime: string;
  bio?: string;
  languages?: string[];
  department?: string;
  slotMinutes?: number;
}

function assertSupabaseConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(supabaseConfigError);
  }
}

export async function signUpPatient(input: PatientSignUpInput) {
  assertSupabaseConfigured();

  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        role: 'patient',
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function signUpDoctor(input: DoctorSignUpInput) {
  assertSupabaseConfigured();

  const { data, error } = await supabase.functions.invoke('signup-user', {
    body: {
      ...input,
      role: 'doctor',
      email: input.email.trim().toLowerCase(),
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function signIn(email: string, password: string) {
  assertSupabaseConfigured();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    await logActivity(null, 'signin_failed', { email, error: error.message });
    throw new Error(error.message);
  }

  if (data.user) {
    await logActivity(data.user.id, 'signed_in', {
      email: data.user.email ?? email,
      role: (data.user.user_metadata?.role as string) ?? 'patient',
    });
  }

  return data;
}

export async function signOut() {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

export async function sendPasswordReset(email: string) {
  assertSupabaseConfigured();

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: getPasswordResetRedirectUrl(),
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function updatePassword(password: string) {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw new Error(error.message);
  }
}

export async function getSession() {
  assertSupabaseConfigured();
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(error.message);
  }
  return data.session;
}

export async function getCurrentUserProfile(userId: string): Promise<AppUser | null> {
  const { data: rpcData, error: rpcError } = await supabase.rpc('get_my_profile');

  if (!rpcError && rpcData) {
    const profile = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    if (profile) {
      return profile as AppUser;
    }
  }

  const { data, error } = await supabase
    .from('users')
    .select('id,full_name,role,avatar_url,is_active,created_at,updated_at,last_sign_in_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  const { data: authData } = await supabase.auth.getUser();

  return {
    ...(data as AppUser),
    email: authData.user?.email ?? null,
    phone: null,
    medical_history: null,
  } as AppUser;
}

export async function getProfileFromSession(): Promise<AppUser | null> {
  assertSupabaseConfigured();

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  const profile = await getCurrentUserProfile(data.user.id).catch(() => null);
  if (profile) {
    return profile;
  }

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    full_name: (data.user.user_metadata?.full_name as string) ?? 'User',
    role: normalizeRole(data.user.user_metadata?.role as string | undefined),
    avatar_url: (data.user.user_metadata?.avatar_url as string | undefined) ?? null,
    created_at: data.user.created_at,
    last_sign_in_at: data.user.last_sign_in_at,
  };
}

export async function ensureDoctorProfile(user: {
  id: string;
  full_name?: string;
  email?: string;
  role?: string;
  user_metadata?: Record<string, unknown>;
}) {
  const role = normalizeRole((user.user_metadata?.role as string | undefined) ?? user.role);
  if (role !== 'doctor') {
    return;
  }

  const { data: existing, error } = await supabase
    .from('doctors')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (existing) {
    return;
  }

  const meta = user.user_metadata ?? {};
  const hospitalName = String(meta.hospitalName ?? meta.hospital_name ?? '').trim();
  const specialization = String(meta.specialization ?? '').trim();

  if (!hospitalName || !specialization) {
    return;
  }

  const { error: onboardError } = await supabase.rpc('onboard_doctor', {
    p_hospital_name: hospitalName,
    p_hospital_city: String(meta.hospitalCity ?? meta.hospital_city ?? 'Not provided'),
    p_specialization: specialization,
    p_experience_years: Number(meta.experienceYears ?? 0),
    p_qualifications: toStringArray(meta.qualifications),
    p_consultation_fee: Number(meta.consultationFee ?? 0),
    p_consultation_days: toStringArray(meta.consultationDays),
    p_consultation_time: String(meta.consultationTime ?? '09:00-13:00'),
    p_bio: meta.bio ? String(meta.bio) : null,
    p_languages: toStringArray(meta.languages),
    p_department: meta.department ? String(meta.department) : null,
  });

  if (onboardError) {
    console.warn('Doctor onboarding skipped:', onboardError.message);
  }
}

export async function updateOwnProfile(input: {
  userId: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
}) {
  const { error } = await supabase
    .from('users')
    .update({
      full_name: input.fullName.trim(),
      phone: input.phone?.trim() || null,
      avatar_url: input.avatarUrl?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.userId);

  if (error) {
    throw new Error(error.message);
  }

  await logActivity(input.userId, 'profile_updated', {});
}

export async function logActivity(
  userId: string | null,
  action: string,
  metadata: Record<string, unknown> = {}
) {
  const { error } = await supabase.from('activity_logs').insert({
    user_id: userId,
    action,
    metadata,
  });

  if (error) {
    console.warn('Activity log skipped:', error.message);
  }
}

export function normalizeRole(value: string | undefined | null): UserRole {
  if (value === 'doctor' || value === 'admin' || value === 'superadmin') {
    return value;
  }
  return 'patient';
}

export function getPasswordResetRedirectUrl() {
  const configuredUrl =
    (process.env.EXPO_PUBLIC_APP_URL as string | undefined) ??
    (process.env.EXPO_PUBLIC_WEB_URL as string | undefined) ??
    (Constants.expoConfig?.extra?.appUrl as string | undefined) ??
    undefined;

  if (configuredUrl && !configuredUrl.includes('your-production-domain')) {
    return configuredUrl.replace(/\/$/, '') + '/reset-password';
  }

  return Linking.createURL('/reset-password');
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

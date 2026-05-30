import { isSupabaseConfigured, supabase, supabaseConfigError } from '@supabase/client';
import type { UserRole } from '@app-types/domain';

interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
}

interface DoctorSignUpInput extends SignUpInput {
  specialization: string;
  experienceYears: number;
  hospitalName: string;
  qualifications: string[];
  consultationFee: number;
  consultationDays: string[];
  consultationTime: string;
  rating: number;
  reviewCount: number;
}

export async function signUp(input: SignUpInput) {
  assertSupabaseConfigured();

  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
        role: input.role,
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data.user) {
    await syncUserProfile({
      userId: data.user.id,
      email: input.email,
      fullName: input.fullName,
      role: input.role,
      action: 'signed_up',
    });
  }

  return data;
}

export async function signUpDoctor(input: DoctorSignUpInput) {
  const data = await signUp({
    email: input.email,
    password: input.password,
    fullName: input.fullName,
    role: 'doctor',
  });

  if (!data.user) {
    return data;
  }

  const { data: hospital, error: hospitalError } = await supabase
    .from('hospitals')
    .upsert(
      {
        name: input.hospitalName,
        address: 'Not provided',
        city: 'Not provided',
      },
      { onConflict: 'name' }
    )
    .select('id')
    .single();

  if (hospitalError) {
    throw new Error(hospitalError.message);
  }

  const { data: doctor, error: doctorError } = await supabase
    .from('doctors')
    .upsert(
      {
        user_id: data.user.id,
        hospital_id: hospital.id,
        doctor_name: input.fullName,
        specialization: input.specialization,
        experience_years: input.experienceYears,
        qualifications: input.qualifications,
        consultation_fee: input.consultationFee,
        rating: input.rating,
        review_count: input.reviewCount,
      },
      { onConflict: 'user_id' }
    )
    .select('id')
    .single();

  if (doctorError) {
    throw new Error(doctorError.message);
  }

  const { error: scheduleError } = await supabase.from('doctor_consultation_schedule').insert({
    doctor_id: doctor.id,
    consultation_days: input.consultationDays,
    consultation_time: input.consultationTime,
  });

  if (scheduleError) {
    console.warn('Doctor schedule creation failed:', scheduleError.message);
  }

  return data;
}

export async function signIn(email: string, password: string) {
  assertSupabaseConfigured();

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    throw new Error(error.message);
  }

  if (data.user) {
    await syncUserProfile({
      userId: data.user.id,
      email: data.user.email ?? email,
      fullName: (data.user.user_metadata?.full_name as string) ?? email.split('@')[0],
      role: ((data.user.user_metadata?.role as UserRole | undefined) ?? 'patient') as UserRole,
      action: 'signed_in',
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

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'hospitalscheduler://reset-password',
  });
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

export async function getCurrentUserProfile(userId: string) {
  const { data, error } = await supabase.from('users').select('*').eq('id', userId).single();
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

function assertSupabaseConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(supabaseConfigError);
  }
}

async function syncUserProfile(input: { userId: string; email: string; fullName: string; role: UserRole; action: string }) {
  const { data, error } = await supabase.functions.invoke('sync-user-profile', {
    body: {
      userId: input.userId,
      email: input.email,
      fullName: input.fullName,
      role: input.role,
      action: input.action,
    },
  });

  if (error) {
    console.warn('User profile sync skipped:', error.message);
    return;
  }

  if (data?.error) {
    console.warn('User profile sync skipped:', data.error);
  }
}

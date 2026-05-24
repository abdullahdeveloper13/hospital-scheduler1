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
      emailRedirectTo: 'hospitalscheduler://auth/callback',
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data.user) {
    await syncCurrentUserProfile({
      id: data.user.id,
      email: input.email,
      fullName: input.fullName,
      role: input.role,
    });
    await logActivity(data.user.id, 'signed_up');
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
    await syncCurrentUserProfile({
      id: data.user.id,
      email: data.user.email ?? email,
      fullName: (data.user.user_metadata?.full_name as string) ?? email.split('@')[0],
      role: ((data.user.user_metadata?.role as UserRole | undefined) ?? 'patient') as UserRole,
    });
    await logActivity(data.user.id, 'signed_in');
  }

  return data;
}

export async function signOut() {
  assertSupabaseConfigured();

  const { data } = await supabase.auth.getUser();
  const userId = data.user?.id;
  if (userId) {
    await logActivity(userId, 'signed_out');
  }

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

async function syncCurrentUserProfile(input: {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}) {
  const { error } = await supabase.from('users').upsert(
    {
      id: input.id,
      email: input.email,
      full_name: input.fullName,
      role: input.role,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (error) {
    console.warn('Profile sync failed:', error.message);
  }
}

async function logActivity(userId: string, action: string) {
  const { data: profile } = await supabase.from('users').select('role').eq('id', userId).single();
  const { error } = await supabase.from('user_activity').insert({
    user_id: userId,
    action,
    metadata: { actor_role: profile?.role ?? null },
  });

  if (error) {
    console.warn('Activity log failed:', error.message);
  }
}

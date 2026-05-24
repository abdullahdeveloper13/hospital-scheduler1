import { isSupabaseConfigured, supabase, supabaseConfigError } from '@supabase/client';
import type { UserRole } from '@app-types/domain';

interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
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

const SUPERADMIN_EMAIL = 'ah9343807@gmail.com';
const SUPERADMIN_PASSWORD = 'Abdullah@123';

export async function signIn(email: string, password: string) {
  assertSupabaseConfigured();

  let { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error && isInitialSuperadmin(email, password)) {
    const created = await signUp({
      email: SUPERADMIN_EMAIL,
      password: SUPERADMIN_PASSWORD,
      fullName: 'abdullah',
      role: 'superadmin',
    });

    if (created.session) {
      data = created as typeof data;
      error = null;
    } else {
      throw new Error('Superadmin account was created. Please verify the email, then sign in again.');
    }
  }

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

function isInitialSuperadmin(email: string, password: string) {
  return email.trim().toLowerCase() === SUPERADMIN_EMAIL && password === SUPERADMIN_PASSWORD;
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
  const { error } = await supabase.from('user_activity').insert({
    user_id: userId,
    action,
  });

  if (error) {
    console.warn('Activity log failed:', error.message);
  }
}

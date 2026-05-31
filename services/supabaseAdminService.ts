import { supabase } from '@supabase/client';
import type { AppUser, UserActivity } from '@app-types/domain';

export async function getAdminDashboard(role: AppUser['role']) {
  const allowedRoles = role === 'superadmin' ? ['patient', 'doctor', 'admin', 'superadmin'] : ['patient', 'doctor'];

  const [usersResult, activityResult] = await Promise.all([
    supabase
      .from('users')
      .select('id,email,full_name,role,avatar_url,created_at,last_sign_in_at')
      .in('role', allowedRoles)
      .order('created_at', { ascending: false }),
    supabase
      .from('user_activity')
      .select('id,user_id,action,metadata,created_at,users(full_name,email,role)')
      .order('created_at', { ascending: false })
      .limit(250),
  ]);

  if (usersResult.error) {
    throw new Error(usersResult.error.message);
  }

  if (activityResult.error) {
    throw new Error(activityResult.error.message);
  }

  const rawActivities = (activityResult.data ?? []) as unknown as UserActivity[];
  const activities =
    role === 'superadmin'
      ? rawActivities
      : rawActivities.filter((activity) => {
          const actor = Array.isArray(activity.users) ? activity.users[0] : activity.users;
          return !actor || actor.role === 'patient' || actor.role === 'doctor';
      });

  return {
    users: (usersResult.data ?? []) as AppUser[],
    activities,
  };
}

export async function createAdmin(input: { email: string; password: string; fullName: string }) {
  const { data, error } = await supabase.functions.invoke('create-admin', {
    body: input,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function createUser(input: { email: string; password: string; fullName: string }) {
  const { data, error } = await supabase.functions.invoke('create-user', {
    body: input,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function createDoctor(input: {
  email: string;
  password: string;
  fullName: string;
  specialization: string;
  experienceYears: number;
  hospitalName: string;
  qualifications: string[];
  consultationFee: number;
  consultationDays: string[];
  consultationTime: string;
  rating: number;
  reviewCount: number;
}) {
  const { data, error } = await supabase.functions.invoke('create-doctor', {
    body: input,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

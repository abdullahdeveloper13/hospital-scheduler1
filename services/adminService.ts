import { supabase } from '@supabase/client';
import type { AdminDashboard, AppUser, DoctorProfile, UserRole } from '@app-types/domain';
import { listActivityLogs, logActivity } from '@services/activityService';
import { normalizeDoctor } from '@services/hospitalService';

export async function getAdminDashboard(): Promise<AdminDashboard> {
  const count = async (table: string, apply?: (query: any) => any): Promise<number> => {
    let query = supabase.from(table).select('id', { count: 'exact', head: true });
    if (apply) query = apply(query);
    const { count: value, error } = await query;
    if (error) throw new Error(error.message);
    return value ?? 0;
  };

  const [
    totalPatients,
    totalDoctors,
    totalHospitals,
    totalDiseases,
    totalAppointments,
    pendingAppointments,
    confirmedAppointments,
    completedAppointments,
    cancelledAppointments,
    totalConversations,
    recentUsers,
    recentActivity,
  ] = await Promise.all([
    count('users', (q) => q.eq('role', 'patient')),
    count('doctors'),
    count('hospitals'),
    count('diseases'),
    count('appointments'),
    count('appointments', (q) => q.eq('status', 'pending')),
    count('appointments', (q) => q.eq('status', 'confirmed')),
    count('appointments', (q) => q.eq('status', 'completed')),
    count('appointments', (q) => q.eq('status', 'cancelled')),
    count('chats'),
    listUsers({}).then((users) => users.slice(0, 8)).catch(() => []),
    listActivityLogs(15).catch(() => []),
  ]);

  return {
    totalPatients,
    totalDoctors,
    totalHospitals,
    totalDiseases,
    totalAppointments,
    pendingAppointments,
    confirmedAppointments,
    completedAppointments,
    cancelledAppointments,
    totalConversations,
    recentUsers,
    recentActivity,
  };
}

export async function listUsers(options: { role?: UserRole; search?: string } = {}): Promise<AppUser[]> {
  const { data: rpcData, error: rpcError } = await supabase.rpc('admin_list_users', {
    p_role: options.role ?? null,
    p_search: options.search?.trim() || null,
  });

  if (!rpcError) {
    return ((rpcData ?? []) as AppUser[]).sort((a, b) =>
      String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))
    );
  }

  let query = supabase
    .from('users')
    .select('id,email,full_name,role,phone,avatar_url,is_active,created_at,last_sign_in_at')
    .order('created_at', { ascending: false });

  if (options.role) query = query.eq('role', options.role);

  if (options.search?.trim()) {
    const term = options.search.trim();
    query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  }

  const { data, error } = await query.limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as AppUser[];
}

export async function setUserActive(userId: string, isActive: boolean) {
  const { error } = await supabase.rpc('admin_set_user_active', {
    p_user_id: userId,
    p_is_active: isActive,
  });

  if (error) {
    const fallback = await supabase.from('users').update({ is_active: isActive }).eq('id', userId);
    if (fallback.error) throw new Error(fallback.error.message);
  }

  await logActivity(isActive ? 'user_activated' : 'user_deactivated', {}, { entityType: 'user', entityId: userId });
}

export async function updateUserByAdmin(
  userId: string,
  input: { fullName?: string; phone?: string | null }
) {
  const { error } = await supabase.rpc('admin_update_user', {
    p_user_id: userId,
    p_full_name: input.fullName?.trim() ?? null,
    p_phone: input.phone?.trim() || null,
  });

  if (error) {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (input.fullName !== undefined) patch.full_name = input.fullName.trim();
    if (input.phone !== undefined) patch.phone = input.phone?.trim() || null;
    const fallback = await supabase.from('users').update(patch).eq('id', userId);
    if (fallback.error) throw new Error(fallback.error.message);
  }

  await logActivity('user_updated_by_admin', {}, { entityType: 'user', entityId: userId });
}

export async function listAdminDoctors(): Promise<DoctorProfile[]> {
  const { data, error } = await supabase
    .from('doctors')
    .select(
      'id,user_id,hospital_id,specialization,experience_years,qualifications,consultation_fee,rating,review_count,doctor_name,bio,languages,department,profile_photo_url,is_active,created_at,hospitals(id,name,city),users(id,full_name,avatar_url),doctor_consultation_schedule(*)'
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((row: any) => normalizeDoctor(row));
}

export async function createDoctorAccount(input: {
  email: string;
  password: string;
  fullName: string;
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
}) {
  const { data, error } = await supabase.functions.invoke('create-doctor', { body: input });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
  await logActivity('doctor_created', { email: input.email }, { entityType: 'doctor' });
  return data;
}

export async function createPatientAccount(input: { email: string; password: string; fullName: string }) {
  const { data, error } = await supabase.functions.invoke('create-user', { body: input });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
  await logActivity('patient_created', { email: input.email }, { entityType: 'user' });
  return data;
}

export async function createAdminAccount(input: { email: string; password: string; fullName: string }) {
  const { data, error } = await supabase.functions.invoke('create-admin', { body: input });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
  await logActivity('admin_created', { email: input.email }, { entityType: 'admin' });
  return data;
}

export async function listAppointmentsForAdmin() {
  const { data, error } = await supabase
    .from('appointments')
    .select(
      'id,patient_id,doctor_id,starts_at,ends_at,status,notes,created_at,users(id,full_name),doctors(id,doctor_name,specialization,hospitals(name,city))'
    )
    .order('starts_at', { ascending: false })
    .limit(500);

  if (error) throw new Error(error.message);

  return (data ?? []).map((row: any) => ({
    ...row,
    patient: Array.isArray(row.users) ? row.users[0] : row.users,
    doctor: Array.isArray(row.doctors) ? row.doctors[0] : row.doctors,
  }));
}

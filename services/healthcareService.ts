import { supabase } from '@supabase/client';
import type {
  AppNotification,
  AppUser,
  Disease,
  DiseaseCategory,
  DoctorProfile,
  DoctorRequest,
  HelpTicket,
  UserActivity,
} from '@app-types/domain';

export async function getDoctors() {
  const { data, error } = await supabase
    .from('doctors')
    .select('id,user_id,hospital_id,specialization,experience_years,qualifications,consultation_fee,rating,review_count,doctor_name,hospitals(name)')
    .order('rating', { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((doctor: any) => ({
    ...doctor,
    hospital_name: doctor.hospitals?.name ?? 'Hospital not set',
  })) as DoctorProfile[];
}

export async function sendDoctorRequest(input: { userId: string; doctorId: string; question: string }) {
  const { data, error } = await supabase
    .from('doctor_requests')
    .insert({
      user_id: input.userId,
      doctor_id: input.doctorId,
      question: input.question,
      status: 'sent',
    })
    .select('*,doctors(doctor_name,specialization)')
    .single();

  if (error) throw new Error(error.message);
  await logActivity(input.userId, 'request_creation', { doctor_id: input.doctorId });
  await notifyDoctor(input.doctorId, 'New user request', 'A patient sent you a new consultation request.');
  return data as DoctorRequest;
}

export async function getRequestsForUser(userId: string) {
  const { data, error } = await supabase
    .from('doctor_requests')
    .select('*,doctors(doctor_name,specialization)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as DoctorRequest[];
}

export async function getRequestsForDoctor(userId: string) {
  const { data: doctor, error: doctorError } = await supabase.from('doctors').select('id').eq('user_id', userId).single();
  if (doctorError) throw new Error(doctorError.message);

  const { data, error } = await supabase
    .from('doctor_requests')
    .select('*,users(full_name,email)')
    .eq('doctor_id', doctor.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as DoctorRequest[];
}

export async function answerDoctorRequest(input: { requestId: string; doctorUserId: string; answer: string }) {
  const { data, error } = await supabase
    .from('doctor_requests')
    .update({ answer: input.answer, status: 'answered', answered_at: new Date().toISOString() })
    .eq('id', input.requestId)
    .select('id,user_id,doctor_id')
    .single();

  if (error) throw new Error(error.message);
  await createNotification(data.user_id, 'Doctor answered', 'Your doctor request has been answered.', 'doctor_answer');
  await logActivity(input.doctorUserId, 'doctor_answers', { request_id: input.requestId });
}

export async function rateDoctorRequest(input: { requestId: string; userId: string; rating: number }) {
  const { data: request, error: requestError } = await supabase
    .from('doctor_requests')
    .update({ rating: input.rating })
    .eq('id', input.requestId)
    .eq('user_id', input.userId)
    .select('doctor_id')
    .single();

  if (requestError) throw new Error(requestError.message);

  const { error: ratingError } = await supabase.from('reviews_ratings').upsert(
    {
      request_id: input.requestId,
      user_id: input.userId,
      doctor_id: request.doctor_id,
      rating: input.rating,
    },
    { onConflict: 'request_id' }
  );

  if (ratingError) throw new Error(ratingError.message);
  await supabase.rpc('refresh_doctor_rating', { target_doctor_id: request.doctor_id });
  await logActivity(input.userId, 'user_ratings', { request_id: input.requestId, rating: input.rating });
}

export async function getNotifications(userId: string) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as AppNotification[];
}

export async function getUnreadNotificationCount(userId: string) {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function markNotificationRead(id: string) {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function getDiseases() {
  const [categoriesResult, diseasesResult] = await Promise.all([
    supabase.from('disease_categories').select('*').order('name'),
    supabase.from('diseases').select('*,disease_categories(name)').order('name'),
  ]);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);
  if (diseasesResult.error) throw new Error(diseasesResult.error.message);
  return {
    categories: (categoriesResult.data ?? []) as DiseaseCategory[],
    diseases: (diseasesResult.data ?? []) as Disease[],
  };
}

export async function getTickets(role: AppUser['role'], userId: string) {
  let query = supabase.from('help_tickets').select('*,users(full_name,email,role)').order('created_at', { ascending: false });
  if (role !== 'admin' && role !== 'superadmin') {
    query = query.eq('user_id', userId);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as HelpTicket[];
}

export async function createTicket(input: { userId: string; subject: string; message: string }) {
  const { data, error } = await supabase
    .from('help_tickets')
    .insert({ user_id: input.userId, subject: input.subject, message: input.message })
    .select()
    .single();

  if (error) throw new Error(error.message);
  await logActivity(input.userId, 'ticket_creation', { ticket_id: data.id });
  await notifyAdmins('New support ticket', input.subject);
  return data as HelpTicket;
}

export async function answerTicket(input: { ticketId: string; adminId: string; answer: string; close?: boolean }) {
  const { data, error } = await supabase
    .from('help_tickets')
    .update({
      answer: input.answer,
      status: input.close ? 'closed' : 'answered',
      answered_by: input.adminId,
      answered_at: new Date().toISOString(),
    })
    .eq('id', input.ticketId)
    .select('user_id,subject')
    .single();

  if (error) throw new Error(error.message);
  await createNotification(data.user_id, 'Support ticket answered', data.subject, 'ticket_answered');
}

export async function updateProfile(input: { userId: string; fullName: string; phone?: string }) {
  const { error } = await supabase
    .from('users')
    .update({ full_name: input.fullName, phone: input.phone, updated_at: new Date().toISOString() })
    .eq('id', input.userId);
  if (error) throw new Error(error.message);
  await logActivity(input.userId, 'profile_updates');
}

export async function deleteUser(id: string) {
  const { error } = await supabase.from('users').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function getActivityLogs(role: AppUser['role']) {
  const { data, error } = await supabase
    .from('user_activity')
    .select('*,users(full_name,email,role)')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);

  const logs = (data ?? []) as UserActivity[];
  return role === 'superadmin'
    ? logs
    : logs.filter((log) => {
        const actor = Array.isArray(log.users) ? log.users[0] : log.users;
        return actor?.role === 'patient' || actor?.role === 'doctor';
      });
}

async function createNotification(userId: string, title: string, body: string, type: string) {
  await supabase.from('notifications').insert({ user_id: userId, title, body, type });
}

async function notifyDoctor(doctorId: string, title: string, body: string) {
  const { data } = await supabase.from('doctors').select('user_id').eq('id', doctorId).single();
  if (data?.user_id) {
    await createNotification(data.user_id, title, body, 'doctor_request');
  }
}

async function notifyAdmins(title: string, body: string) {
  const { data } = await supabase.from('users').select('id').in('role', ['admin', 'superadmin']);
  if (data?.length) {
    await supabase.from('notifications').insert(data.map((admin) => ({ user_id: admin.id, title, body, type: 'support' })));
  }
}

async function logActivity(userId: string, action: string, metadata: Record<string, unknown> = {}) {
  await supabase.from('user_activity').insert({ user_id: userId, action, metadata });
}

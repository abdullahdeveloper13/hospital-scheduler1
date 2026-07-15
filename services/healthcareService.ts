import { supabase } from '@supabase/client';
import type {
  AppNotification,
  AppUser,
  Disease,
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
  const [diseasesResult, doctorsResult] = await Promise.all([fetchDiseases(), getDoctors()]);
  return {
    diseases: diseasesResult,
    doctors: doctorsResult,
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
    .limit(250);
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

async function fetchDiseases() {
  const { data, error } = await supabase
    .from('diseases')
    .select('id,category,disease_name,symptoms,causes,prevention,treatments,risk_factors,body_system,severity,icd10_code,created_at')
    .order('category', { ascending: true, nullsLast: true })
    .order('disease_name', { ascending: true, nullsLast: true });

  if (error) {
    throw new Error(error.message);
  }

  return normalizeDiseases(data ?? []);
}

function normalizeDiseases(rows: any[]): Disease[] {
  return rows.map((row) => {
    const symptoms = Array.isArray(row.symptoms) ? row.symptoms.join(', ') : row.symptoms ?? null;

    return {
      id: Number(row.id),
      category: row.category ?? null,
      disease_name: row.disease_name ?? null,
      symptoms,
      causes: row.causes ?? null,
      prevention: row.prevention ?? null,
      treatments: row.treatments ?? null,
      risk_factors: row.risk_factors ?? null,
      body_system: row.body_system ?? null,
      severity: row.severity ?? null,
      icd10_code: row.icd10_code ?? null,
      created_at: row.created_at ?? null,
    } satisfies Disease;
  });
}

import { supabase } from '@supabase/client';
import type { Appointment, AppointmentStatus, UserRole } from '@app-types/domain';
import { logActivity } from '@services/activityService';
import { getDoctorByUserId } from '@services/doctorService';

const APPOINTMENT_COLUMNS =
  'id,patient_id,doctor_id,starts_at,ends_at,status,notes,payment_status,created_at,updated_at';

const DOCTOR_EMBED =
  'doctors(id,user_id,hospital_id,specialization,experience_years,qualifications,consultation_fee,rating,review_count,doctor_name,bio,languages,department,profile_photo_url,is_active,hospitals(id,name,city,address),users(id,full_name,avatar_url))';

const PATIENT_EMBED = 'users(id,full_name,avatar_url)';

export async function getMyAppointments(userId: string, role: UserRole): Promise<Appointment[]> {
  if (role === 'doctor') {
    const doctor = await getDoctorByUserId(userId);
    if (!doctor) return [];

    const { data, error } = await supabase
      .from('appointments')
      .select(`${APPOINTMENT_COLUMNS},${PATIENT_EMBED}`)
      .eq('doctor_id', doctor.id)
      .order('starts_at', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []).map(normalizeAppointment);
  }

  if (role === 'admin' || role === 'superadmin') {
    const { data, error } = await supabase
      .from('appointments')
      .select(`${APPOINTMENT_COLUMNS},${PATIENT_EMBED},${DOCTOR_EMBED}`)
      .order('starts_at', { ascending: false })
      .limit(500);

    if (error) throw new Error(error.message);
    return (data ?? []).map(normalizeAppointment);
  }

  const { data, error } = await supabase
    .from('appointments')
    .select(`${APPOINTMENT_COLUMNS},${DOCTOR_EMBED}`)
    .eq('patient_id', userId)
    .order('starts_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map(normalizeAppointment);
}

export async function getUpcomingAppointments(userId: string, role: UserRole, limit = 5): Promise<Appointment[]> {
  const all = await getMyAppointments(userId, role);
  const now = Date.now();
  return all
    .filter((appointment) => {
      const time = new Date(appointment.starts_at).getTime();
      return time >= now && (appointment.status === 'pending' || appointment.status === 'confirmed');
    })
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
    .slice(0, limit);
}

export async function requestAppointment(input: {
  doctorId: string;
  startsAt: string;
  endsAt: string;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc('request_appointment', {
    p_doctor_id: input.doctorId,
    p_starts_at: input.startsAt,
    p_ends_at: input.endsAt,
    p_notes: input.notes?.trim() || null,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as string;
}

export async function setAppointmentStatus(appointmentId: string, status: AppointmentStatus) {
  const { error } = await supabase.rpc('set_appointment_status', {
    p_appointment_id: appointmentId,
    p_status: status,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function cancelAppointment(appointmentId: string) {
  await setAppointmentStatus(appointmentId, 'cancelled');
}

export async function rescheduleAppointment(appointmentId: string, startsAt: string, endsAt: string) {
  const { error } = await supabase.rpc('reschedule_appointment', {
    p_appointment_id: appointmentId,
    p_starts_at: startsAt,
    p_ends_at: endsAt,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export interface AppointmentCounts {
  total: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  rejected: number;
}

export async function getAppointmentCounts(userId: string, role: UserRole): Promise<AppointmentCounts> {
  let base = supabase.from('appointments').select('id', { count: 'exact', head: true });

  if (role === 'doctor') {
    const doctor = await getDoctorByUserId(userId);
    if (!doctor) {
      return { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0, rejected: 0 };
    }
    base = base.eq('doctor_id', doctor.id);
  } else if (role === 'patient') {
    base = base.eq('patient_id', userId);
  }

  const countFor = async (status?: AppointmentStatus) => {
    let query = base;
    if (status) query = query.eq('status', status);
    const { count, error } = await query;
    if (error) throw new Error(error.message);
    return count ?? 0;
  };

  const [total, pending, confirmed, completed, cancelled, rejected] = await Promise.all([
    countFor(),
    countFor('pending'),
    countFor('confirmed'),
    countFor('completed'),
    countFor('cancelled'),
    countFor('rejected'),
  ]);

  return { total, pending, confirmed, completed, cancelled, rejected };
}

export async function logAppointmentAction(action: string, appointmentId: string, metadata: Record<string, unknown> = {}) {
  await logActivity(action, metadata, { entityType: 'appointment', entityId: appointmentId });
}

export function normalizeAppointment(row: any): Appointment {
  const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
  const patient = Array.isArray(row.users) ? row.users[0] : row.users;

  return {
    ...row,
    doctor: doctor
      ? {
          ...doctor,
          hospital_name: doctor.hospitals?.name ?? null,
          hospital_city: doctor.hospitals?.city ?? null,
          user: doctor.users ?? null,
        }
      : null,
    patient: patient ?? null,
  } as Appointment;
}

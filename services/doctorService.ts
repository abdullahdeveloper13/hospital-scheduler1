import { supabase } from '@supabase/client';
import type { Appointment, AppUser, DoctorProfile, DoctorSchedule, TimeSlot } from '@app-types/domain';
import { logActivity } from '@services/activityService';
import { normalizeDoctor } from '@services/hospitalService';

export interface DoctorFilters {
  search?: string;
  specialization?: string;
  hospitalId?: string;
  city?: string;
  maxFee?: number;
  availableOnly?: boolean;
}

const DOCTOR_COLUMNS =
  'id,user_id,hospital_id,specialization,experience_years,qualifications,consultation_fee,rating,review_count,doctor_name,bio,languages,department,profile_photo_url,is_active,created_at,updated_at';

export async function listDoctors(filters: DoctorFilters = {}): Promise<DoctorProfile[]> {
  let hospitalIds: string[] | null = null;

  if (filters.city?.trim()) {
    const { data, error } = await supabase
      .from('hospitals')
      .select('id')
      .ilike('city', filters.city.trim());
    if (error) throw new Error(error.message);
    hospitalIds = (data ?? []).map((row: any) => row.id);
    if (hospitalIds.length === 0) return [];
  }

  let query = supabase
    .from('doctors')
    .select(
      `${DOCTOR_COLUMNS},hospitals(id,name,city,address),users(id,full_name,avatar_url),doctor_consultation_schedule(*)`
    )
    .eq('is_active', true);

  if (filters.search?.trim()) {
    const term = filters.search.trim();
    query = query.or(`doctor_name.ilike.%${term}%,specialization.ilike.%${term}%,department.ilike.%${term}%`);
  }

  if (filters.specialization?.trim()) {
    query = query.ilike('specialization', `%${filters.specialization.trim()}%`);
  }

  if (filters.hospitalId) {
    query = query.eq('hospital_id', filters.hospitalId);
  }

  if (hospitalIds) {
    query = query.in('hospital_id', hospitalIds);
  }

  if (typeof filters.maxFee === 'number') {
    query = query.lte('consultation_fee', filters.maxFee);
  }

  const { data, error } = await query
    .order('rating', { ascending: false })
    .order('experience_years', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: any) => normalizeDoctor(row));
}

export async function getDoctor(id: string): Promise<DoctorProfile> {
  const { data, error } = await supabase
    .from('doctors')
    .select(
      `${DOCTOR_COLUMNS},hospitals(id,name,city,address),users(id,full_name,avatar_url),doctor_consultation_schedule(*)`
    )
    .eq('id', id)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return normalizeDoctor(data);
}

export async function getDoctorByUserId(userId: string): Promise<DoctorProfile | null> {
  const { data, error } = await supabase
    .from('doctors')
    .select(
      `${DOCTOR_COLUMNS},hospitals(id,name,city,address),users(id,full_name,avatar_url),doctor_consultation_schedule(*)`
    )
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ? normalizeDoctor(data) : null;
}

export async function updateDoctorProfile(doctorId: string, input: Partial<DoctorProfile>) {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  const allowed: (keyof DoctorProfile)[] = [
    'specialization',
    'experience_years',
    'qualifications',
    'consultation_fee',
    'bio',
    'languages',
    'department',
    'profile_photo_url',
  ];

  allowed.forEach((field) => {
    if (input[field] !== undefined) {
      patch[field] = input[field];
    }
  });

  const { error } = await supabase.from('doctors').update(patch).eq('id', doctorId);
  if (error) throw new Error(error.message);

  await logActivity('doctor_profile_updated', {}, { entityType: 'doctor', entityId: doctorId });
}

export async function setDoctorActive(doctorId: string, isActive: boolean) {
  const { error } = await supabase.from('doctors').update({ is_active: isActive }).eq('id', doctorId);
  if (error) throw new Error(error.message);
  await logActivity(isActive ? 'doctor_activated' : 'doctor_deactivated', {}, { entityType: 'doctor', entityId: doctorId });
}

export async function getSchedule(doctorId: string): Promise<DoctorSchedule | null> {
  const { data, error } = await supabase
    .from('doctor_consultation_schedule')
    .select('*')
    .eq('doctor_id', doctorId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as DoctorSchedule | null) ?? null;
}

export async function saveSchedule(
  doctorId: string,
  input: { consultation_days: string[]; consultation_time: string; slot_minutes?: number }
) {
  if (!input.consultation_time.trim()) {
    throw new Error('Consultation hours are required, for example 09:00-13:00.');
  }

  const { error } = await supabase.from('doctor_consultation_schedule').upsert(
    {
      doctor_id: doctorId,
      consultation_days: input.consultation_days,
      consultation_time: input.consultation_time.trim(),
      slot_minutes: input.slot_minutes ?? 30,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'doctor_id' }
  );

  if (error) throw new Error(error.message);
  await logActivity('availability_updated', { days: input.consultation_days }, { entityType: 'doctor', entityId: doctorId });
}

export async function listAvailability(doctorId: string, fromIso: string, toIso: string) {
  const { data, error } = await supabase
    .from('doctor_availability')
    .select('*')
    .eq('doctor_id', doctorId)
    .gte('starts_at', fromIso)
    .lte('ends_at', toIso)
    .order('starts_at');

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function blockDate(doctorId: string, dateIso: string) {
  const start = new Date(`${dateIso}T00:00:00`);
  const end = new Date(`${dateIso}T23:59:59`);

  const { error } = await supabase.from('doctor_availability').insert({
    doctor_id: doctorId,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    is_available: false,
  });

  if (error) throw new Error(error.message);
  await logActivity('availability_blocked', { date: dateIso }, { entityType: 'doctor', entityId: doctorId });
}

export async function unblockDate(doctorId: string, dateIso: string) {
  const start = new Date(`${dateIso}T00:00:00`);
  const end = new Date(`${dateIso}T23:59:59`);

  const { error } = await supabase
    .from('doctor_availability')
    .delete()
    .eq('doctor_id', doctorId)
    .eq('is_available', false)
    .gte('starts_at', start.toISOString())
    .lte('ends_at', end.toISOString());

  if (error) throw new Error(error.message);
}

export async function getDoctorSlots(doctorId: string, dateIso: string): Promise<TimeSlot[]> {
  const schedule = await getSchedule(doctorId);
  if (!schedule) return [];

  const date = new Date(`${dateIso}T00:00:00`);
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const days = (schedule.consultation_days ?? []).map((day) => day.toLowerCase());
  if (!days.some((day) => day === weekday || day.slice(0, 3) === weekday.slice(0, 3))) {
    return [];
  }

  const range = parseTimeRange(schedule.consultation_time);
  if (!range) return [];

  const dayStart = new Date(date);
  dayStart.setHours(range.startMinutes, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(range.endMinutes, 0, 0, 0);
  const step = Math.max(schedule.slot_minutes ?? 30, 15);

  const [appointmentsResult, blocksResult] = await Promise.all([
    supabase
      .from('appointments')
      .select('starts_at,ends_at')
      .eq('doctor_id', doctorId)
      .in('status', ['pending', 'confirmed'])
      .gte('starts_at', dayStart.toISOString())
      .lte('starts_at', dayEnd.toISOString()),
    supabase
      .from('doctor_availability')
      .select('starts_at,ends_at')
      .eq('doctor_id', doctorId)
      .eq('is_available', false)
      .gte('starts_at', dayStart.toISOString())
      .lte('ends_at', dayEnd.toISOString()),
  ]);

  if (appointmentsResult.error) throw new Error(appointmentsResult.error.message);
  if (blocksResult.error) throw new Error(blocksResult.error.message);

  const busy = [
    ...(appointmentsResult.data ?? []),
    ...(blocksResult.data ?? []),
  ].map((row: any) => [new Date(row.starts_at).getTime(), new Date(row.ends_at).getTime()]);

  const now = Date.now();
  const slots: TimeSlot[] = [];

  for (let cursor = new Date(dayStart); cursor < dayEnd; cursor = new Date(cursor.getTime() + step * 60000)) {
    const start = new Date(cursor);
    const end = new Date(cursor.getTime() + step * 60000);
    if (end > dayEnd) break;

    const overlaps = busy.some(([busyStart, busyEnd]) => start.getTime() < busyEnd && end.getTime() > busyStart);
    const available = !overlaps && start.getTime() > now;

    slots.push({
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      label: start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      available,
    });
  }

  return slots;
}

export interface DoctorPatientRow {
  patient: Pick<AppUser, 'id' | 'full_name' | 'avatar_url'>;
  appointmentCount: number;
  lastAppointment: Appointment | null;
}

export async function listDoctorPatients(doctorUserId: string): Promise<DoctorPatientRow[]> {
  const doctor = await getDoctorByUserId(doctorUserId);
  if (!doctor) return [];

  const { data, error } = await supabase
    .from('appointments')
    .select('id,patient_id,starts_at,ends_at,status,notes,users(id,full_name,avatar_url)')
    .eq('doctor_id', doctor.id)
    .order('starts_at', { ascending: false });

  if (error) throw new Error(error.message);

  const map = new Map<string, DoctorPatientRow>();

  (data ?? []).forEach((row: any) => {
    const patient = Array.isArray(row.users) ? row.users[0] : row.users;
    if (!patient) return;

    const existing = map.get(row.patient_id);
    if (existing) {
      existing.appointmentCount += 1;
    } else {
      map.set(row.patient_id, {
        patient,
        appointmentCount: 1,
        lastAppointment: row as Appointment,
      });
    }
  });

  return Array.from(map.values()).sort((a, b) => a.patient.full_name.localeCompare(b.patient.full_name));
}

export async function linkDoctorDiseases(doctorId: string, diseaseIds: string[]) {
  const clean = Array.from(new Set(diseaseIds.filter(Boolean)));
  const { error: deleteError } = await supabase.from('doctor_diseases').delete().eq('doctor_id', doctorId);
  if (deleteError) throw new Error(deleteError.message);
  if (clean.length > 0) {
    const { error } = await supabase
      .from('doctor_diseases')
      .insert(clean.map((disease_id) => ({ doctor_id: doctorId, disease_id })));
    if (error) throw new Error(error.message);
  }
}

export function parseTimeRange(value: string | null | undefined): { startMinutes: number; endMinutes: number } | null {
  if (!value) return null;

  const parts = value.split(/\s*[-–to]+\s*/i).filter(Boolean);
  if (parts.length < 2) return null;

  const start = parseClock(parts[0]);
  const end = parseClock(parts[1]);
  if (start === null || end === null || end <= start) return null;

  return { startMinutes: start, endMinutes: end };
}

function parseClock(value: string): number | null {
  const text = value.trim().toLowerCase();
  const match = text.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const meridiem = match[3];

  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;

  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

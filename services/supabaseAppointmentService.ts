import { supabase } from '@supabase/client';
import type { Appointment } from '@app-types/domain';

export async function getMyAppointments(userId: string, role: 'patient' | 'doctor') {
  const column = role === 'doctor' ? 'doctor_id' : 'patient_id';

  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq(column, userId)
    .order('starts_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data as Appointment[];
}

export async function bookAppointment(payload: {
  patient_id: string;
  doctor_id: string;
  starts_at: string;
  ends_at: string;
  notes?: string;
}) {
  const { data, error } = await supabase.rpc('book_appointment', payload);

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateAppointmentStatus(id: string, status: Appointment['status']) {
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
  if (error) {
    throw new Error(error.message);
  }
}

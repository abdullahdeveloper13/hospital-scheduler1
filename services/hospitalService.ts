import { supabase } from '@supabase/client';
import type { Disease, DoctorProfile, Hospital } from '@app-types/domain';
import { logActivity } from '@services/activityService';

export interface HospitalFilters {
  search?: string;
  city?: string;
  specialization?: string;
  diseaseId?: string;
  includeUnpublished?: boolean;
}

const HOSPITAL_COLUMNS =
  'id,name,address,city,latitude,longitude,description,logo_url,image_url,phone,email,departments,facilities,operating_hours,status,is_published,created_at,updated_at';

export async function listHospitals(filters: HospitalFilters = {}): Promise<Hospital[]> {
  let hospitalIds: string[] | null = null;

  if (filters.specialization) {
    const { data, error } = await supabase
      .from('hospital_specialties')
      .select('hospital_id')
      .ilike('specialization', `%${filters.specialization}%`);
    if (error) throw new Error(error.message);
    hospitalIds = (data ?? []).map((row: any) => row.hospital_id);
    if (hospitalIds.length === 0) return [];
  }

  if (filters.diseaseId) {
    const { data, error } = await supabase
      .from('hospital_diseases')
      .select('hospital_id')
      .eq('disease_id', filters.diseaseId);
    if (error) throw new Error(error.message);
    const diseaseHospitalIds = (data ?? []).map((row: any) => row.hospital_id);
    hospitalIds = hospitalIds
      ? hospitalIds.filter((id) => diseaseHospitalIds.includes(id))
      : diseaseHospitalIds;
    if (hospitalIds.length === 0) return [];
  }

  let query = supabase.from('hospitals').select(`${HOSPITAL_COLUMNS}, doctors(id)`);

  if (!filters.includeUnpublished) {
    query = query.eq('is_published', true);
  }

  if (filters.search?.trim()) {
    const term = filters.search.trim();
    query = query.or(`name.ilike.%${term}%,city.ilike.%${term}%,address.ilike.%${term}%,description.ilike.%${term}%`);
  }

  if (filters.city?.trim()) {
    query = query.ilike('city', filters.city.trim());
  }

  if (hospitalIds) {
    query = query.in('id', hospitalIds);
  }

  const { data, error } = await query.order('name', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: any) => ({
    ...row,
    doctor_count: Array.isArray(row.doctors) ? row.doctors.length : 0,
  })) as Hospital[];
}

export async function getHospital(id: string): Promise<{
  hospital: Hospital;
  doctors: DoctorProfile[];
  specialties: string[];
  diseases: Disease[];
}> {
  const [hospitalResult, doctorsResult, specialtiesResult, linksResult] = await Promise.all([
    supabase.from('hospitals').select(HOSPITAL_COLUMNS).eq('id', id).single(),
    supabase
      .from('doctors')
      .select(
        'id,user_id,hospital_id,specialization,experience_years,qualifications,consultation_fee,rating,review_count,doctor_name,bio,languages,department,profile_photo_url,is_active,users(full_name,avatar_url),doctor_consultation_schedule(*)'
      )
      .eq('hospital_id', id)
      .eq('is_active', true)
      .order('rating', { ascending: false }),
    supabase.from('hospital_specialties').select('specialization').eq('hospital_id', id),
    supabase.from('hospital_diseases').select('disease_id').eq('hospital_id', id),
  ]);

  if (hospitalResult.error) throw new Error(hospitalResult.error.message);
  if (doctorsResult.error) throw new Error(doctorsResult.error.message);

  const diseaseIds = (linksResult.data ?? []).map((row: any) => row.disease_id);
  let diseases: Disease[] = [];

  if (diseaseIds.length > 0) {
    const { data, error } = await supabase
      .from('diseases')
      .select('id,name,disease_name,category,description,overview,symptoms,prevention,recommended_specialization,severity,review_status')
      .in('id', diseaseIds)
      .order('name');
    if (error) throw new Error(error.message);
    diseases = (data ?? []) as Disease[];
  }

  const doctors = (doctorsResult.data ?? []).map((row: any) => normalizeDoctor(row));

  return {
    hospital: hospitalResult.data as Hospital,
    doctors,
    specialties: (specialtiesResult.data ?? []).map((row: any) => row.specialization),
    diseases,
  };
}

export async function listHospitalCities(): Promise<string[]> {
  const { data, error } = await supabase.from('hospitals').select('city').eq('is_published', true);
  if (error) throw new Error(error.message);
  return Array.from(new Set((data ?? []).map((row: any) => row.city).filter(Boolean))).sort();
}

export async function createHospital(input: Partial<Hospital> & { name: string; address: string; city: string }) {
  const { data, error } = await supabase
    .from('hospitals')
    .insert({
      name: input.name.trim(),
      address: input.address.trim(),
      city: input.city.trim(),
      description: input.description ?? null,
      logo_url: input.logo_url ?? null,
      image_url: input.image_url ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      departments: input.departments ?? [],
      facilities: input.facilities ?? [],
      operating_hours: input.operating_hours ?? null,
      status: input.status ?? 'active',
      is_published: input.is_published ?? true,
      updated_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) throw new Error(error.message);

  if (input.specialties?.length) {
    await setHospitalSpecialties(data.id, input.specialties);
  }

  await logActivity('hospital_created', { name: input.name }, { entityType: 'hospital', entityId: data.id });
  return data.id as string;
}

export async function updateHospital(id: string, input: Partial<Hospital>) {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  const fields: (keyof Hospital)[] = [
    'name',
    'address',
    'city',
    'description',
    'logo_url',
    'image_url',
    'phone',
    'email',
    'departments',
    'facilities',
    'operating_hours',
    'status',
    'is_published',
  ];

  fields.forEach((field) => {
    if (input[field] !== undefined) {
      patch[field] = input[field];
    }
  });

  const { error } = await supabase.from('hospitals').update(patch).eq('id', id);
  if (error) throw new Error(error.message);

  if (input.specialties !== undefined) {
    await setHospitalSpecialties(id, input.specialties ?? []);
  }

  await logActivity('hospital_updated', { name: input.name ?? null }, { entityType: 'hospital', entityId: id });
}

export async function deleteHospital(id: string) {
  const { error } = await supabase.from('hospitals').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity('hospital_deleted', {}, { entityType: 'hospital', entityId: id });
}

export async function setHospitalSpecialties(hospitalId: string, specialties: string[]) {
  const clean = Array.from(new Set(specialties.map((item) => item.trim()).filter(Boolean)));
  const { error: deleteError } = await supabase
    .from('hospital_specialties')
    .delete()
    .eq('hospital_id', hospitalId);
  if (deleteError) throw new Error(deleteError.message);

  if (clean.length > 0) {
    const { error } = await supabase.from('hospital_specialties').insert(
      clean.map((specialization) => ({ hospital_id: hospitalId, specialization }))
    );
    if (error) throw new Error(error.message);
  }
}

export async function setHospitalDiseases(hospitalId: string, diseaseIds: string[]) {
  const clean = Array.from(new Set(diseaseIds.filter(Boolean)));
  const { error: deleteError } = await supabase
    .from('hospital_diseases')
    .delete()
    .eq('hospital_id', hospitalId);
  if (deleteError) throw new Error(deleteError.message);

  if (clean.length > 0) {
    const { error } = await supabase
      .from('hospital_diseases')
      .insert(clean.map((disease_id) => ({ hospital_id: hospitalId, disease_id })));
    if (error) throw new Error(error.message);
  }
}

export function normalizeDoctor(row: any): DoctorProfile {
  const schedule = Array.isArray(row.doctor_consultation_schedule)
    ? row.doctor_consultation_schedule[0]
    : row.doctor_consultation_schedule;
  const user = Array.isArray(row.users) ? row.users[0] : row.users;

  return {
    ...row,
    user: user ?? null,
    schedule: schedule ?? null,
    consultation_days: schedule?.consultation_days ?? [],
    consultation_time: schedule?.consultation_time ?? null,
    hospital_name: row.hospitals?.name ?? row.hospital_name ?? null,
    hospital_city: row.hospitals?.city ?? row.hospital_city ?? null,
  } as DoctorProfile;
}

import { supabase } from '@supabase/client';
import type { Disease, DiseaseCategory, DoctorProfile, Hospital } from '@app-types/domain';
import { logActivity } from '@services/activityService';
import { normalizeDoctor } from '@services/hospitalService';

export interface DiseaseFilters {
  search?: string;
  category?: string;
  specialization?: string;
}

const DISEASE_COLUMNS =
  'id,category_id,name,disease_name,category,description,overview,symptoms,causes,prevention,treatments,risk_factors,body_system,severity,icd10_code,recommended_specialization,source,last_reviewed_at,review_status,created_at,updated_at,disease_categories(id,name)';

export async function listDiseases(filters: DiseaseFilters = {}): Promise<Disease[]> {
  let query = supabase.from('diseases').select(DISEASE_COLUMNS);

  if (filters.search?.trim()) {
    const term = filters.search.trim();
    query = query.or(
      `name.ilike.%${term}%,disease_name.ilike.%${term}%,category.ilike.%${term}%,description.ilike.%${term}%,recommended_specialization.ilike.%${term}%`
    );
  }

  if (filters.category?.trim()) {
    query = query.or(`category.eq.${filters.category.trim()},category.ilike.%${filters.category.trim()}%`);
  }

  if (filters.specialization?.trim()) {
    query = query.ilike('recommended_specialization', `%${filters.specialization.trim()}%`);
  }

  const { data, error } = await query.order('name', { ascending: true });
  if (error) throw new Error(error.message);

  return (data ?? []).map(normalizeDisease);
}

export async function getDisease(id: string): Promise<{
  disease: Disease;
  hospitals: Hospital[];
  doctors: DoctorProfile[];
}> {
  const { data, error } = await supabase.from('diseases').select(DISEASE_COLUMNS).eq('id', id).single();
  if (error) throw new Error(error.message);

  const disease = normalizeDisease(data);

  const [hospitalLinks, doctorLinks] = await Promise.all([
    supabase.from('hospital_diseases').select('hospital_id').eq('disease_id', id),
    supabase.from('doctor_diseases').select('doctor_id').eq('disease_id', id),
  ]);

  const hospitalIds = (hospitalLinks.data ?? []).map((row: any) => row.hospital_id);
  const doctorIds = (doctorLinks.data ?? []).map((row: any) => row.doctor_id);

  let hospitals: Hospital[] = [];
  if (hospitalIds.length > 0) {
    const { data: rows } = await supabase
      .from('hospitals')
      .select('id,name,city,address,phone,description,is_published')
      .in('id', hospitalIds)
      .eq('is_published', true);
    hospitals = (rows ?? []) as Hospital[];
  }

  if (hospitals.length === 0 && disease.recommended_specialization) {
    const { data: specialtyLinks } = await supabase
      .from('hospital_specialties')
      .select('hospital_id')
      .ilike('specialization', `%${disease.recommended_specialization}%`);
    const ids = (specialtyLinks ?? []).map((row: any) => row.hospital_id);
    if (ids.length > 0) {
      const { data: rows } = await supabase
        .from('hospitals')
        .select('id,name,city,address,phone,description,is_published')
        .in('id', ids)
        .eq('is_published', true);
      hospitals = (rows ?? []) as Hospital[];
    }
  }

  let doctors: DoctorProfile[] = [];
  if (doctorIds.length > 0) {
    const { data: rows } = await supabase
      .from('doctors')
      .select(
        'id,user_id,hospital_id,specialization,experience_years,qualifications,consultation_fee,rating,review_count,doctor_name,bio,languages,department,profile_photo_url,is_active,hospitals(id,name,city),users(id,full_name,avatar_url),doctor_consultation_schedule(*)'
      )
      .in('id', doctorIds)
      .eq('is_active', true);
    doctors = (rows ?? []).map((row: any) => normalizeDoctor(row));
  }

  if (doctors.length === 0 && disease.recommended_specialization) {
    const { data: rows } = await supabase
      .from('doctors')
      .select(
        'id,user_id,hospital_id,specialization,experience_years,qualifications,consultation_fee,rating,review_count,doctor_name,bio,languages,department,profile_photo_url,is_active,hospitals(id,name,city),users(id,full_name,avatar_url),doctor_consultation_schedule(*)'
      )
      .ilike('specialization', `%${disease.recommended_specialization}%`)
      .eq('is_active', true)
      .limit(12);
    doctors = (rows ?? []).map((row: any) => normalizeDoctor(row));
  }

  return { disease, hospitals, doctors };
}

export async function listDiseaseCategories(): Promise<DiseaseCategory[]> {
  const { data, error } = await supabase
    .from('disease_categories')
    .select('id,name,description,created_at')
    .order('name');

  if (error) throw new Error(error.message);
  return (data ?? []) as DiseaseCategory[];
}

export async function createDiseaseCategory(input: { name: string; description?: string }) {
  const { data, error } = await supabase
    .from('disease_categories')
    .insert({ name: input.name.trim(), description: input.description?.trim() || null })
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  await logActivity('disease_category_created', { name: input.name }, { entityType: 'disease_category', entityId: data.id });
  return data.id as string;
}

export async function updateDiseaseCategory(id: string, input: { name: string; description?: string }) {
  const { error } = await supabase
    .from('disease_categories')
    .update({ name: input.name.trim(), description: input.description?.trim() || null })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteDiseaseCategory(id: string) {
  const { error } = await supabase.from('disease_categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity('disease_category_deleted', {}, { entityType: 'disease_category', entityId: id });
}

export async function createDisease(input: Partial<Disease> & { name: string; category_id: string }) {
  const { data, error } = await supabase
    .from('diseases')
    .insert(buildDiseasePayload(input))
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  await logActivity('disease_created', { name: input.name }, { entityType: 'disease', entityId: data.id });
  return data.id as string;
}

export async function updateDisease(id: string, input: Partial<Disease>) {
  const { error } = await supabase.from('diseases').update(buildDiseasePayload(input, true)).eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity('disease_updated', { name: input.name ?? null }, { entityType: 'disease', entityId: id });
}

export async function deleteDisease(id: string) {
  const { error } = await supabase.from('diseases').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity('disease_deleted', {}, { entityType: 'disease', entityId: id });
}

function buildDiseasePayload(input: Partial<Disease>, partial = false) {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (input.name !== undefined) {
    payload.name = input.name.trim();
    payload.disease_name = input.name.trim();
  }
  if (input.category_id !== undefined) payload.category_id = input.category_id;
  if (input.category !== undefined) payload.category = input.category;
  if (input.description !== undefined) payload.description = input.description;
  if (input.overview !== undefined) payload.overview = input.overview;
  if (input.symptoms !== undefined) {
    payload.symptoms = Array.isArray(input.symptoms)
      ? input.symptoms
      : String(input.symptoms)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
  }
  if (input.causes !== undefined) payload.causes = input.causes;
  if (input.prevention !== undefined) payload.prevention = input.prevention;
  if (input.treatments !== undefined) payload.treatments = input.treatments;
  if (input.risk_factors !== undefined) payload.risk_factors = input.risk_factors;
  if (input.body_system !== undefined) payload.body_system = input.body_system;
  if (input.severity !== undefined) payload.severity = input.severity;
  if (input.icd10_code !== undefined) payload.icd10_code = input.icd10_code;
  if (input.recommended_specialization !== undefined) {
    payload.recommended_specialization = input.recommended_specialization;
  }
  if (input.source !== undefined) payload.source = input.source;
  if (input.last_reviewed_at !== undefined) payload.last_reviewed_at = input.last_reviewed_at || null;
  if (input.review_status !== undefined) payload.review_status = input.review_status;

  if (!partial && !payload.description) {
    payload.description = input.overview ?? 'Information pending review.';
  }

  return payload;
}

export function normalizeDisease(row: any): Disease {
  const categoryRef = Array.isArray(row.disease_categories) ? row.disease_categories[0] : row.disease_categories;
  let symptoms: string[] = [];

  if (Array.isArray(row.symptoms)) {
    symptoms = row.symptoms.map(String);
  } else if (typeof row.symptoms === 'string' && row.symptoms.trim()) {
    symptoms = row.symptoms.split(',').map((item: string) => item.trim());
  }

  return {
    ...row,
    name: row.name ?? row.disease_name ?? 'Unnamed condition',
    disease_name: row.disease_name ?? row.name ?? 'Unnamed condition',
    category: row.category ?? categoryRef?.name ?? null,
    category_ref: categoryRef ?? null,
    symptoms,
    recommended_specialization: row.recommended_specialization ?? null,
    review_status: row.review_status ?? 'pending_review',
  } as Disease;
}

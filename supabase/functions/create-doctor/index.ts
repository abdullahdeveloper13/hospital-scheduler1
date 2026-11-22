// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Supabase function environment is missing required keys.');
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: requesterData, error: requesterError } = await userClient.auth.getUser();
    if (requesterError || !requesterData.user) {
      throw new Error('You must be signed in.');
    }

    const { data: requesterProfile, error: profileError } = await adminClient.from('users').select('role').eq('id', requesterData.user.id).single();
    if (profileError || !requesterProfile || !['admin', 'superadmin'].includes(requesterProfile.role)) {
      throw new Error('Only admins can create doctors.');
    }

    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const fullName = String(body.fullName ?? '').trim();
    const specialization = String(body.specialization ?? '').trim();
    const hospitalName = String(body.hospitalName ?? '').trim();

    if (!email || !password || !fullName || !specialization || !hospitalName) {
      throw new Error('Full name, email, password, specialization, and hospital name are required.');
    }

    const qualifications = Array.isArray(body.qualifications) ? body.qualifications : [];
    const consultationDays = Array.isArray(body.consultationDays) ? body.consultationDays : [];

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: 'doctor',
      },
    });

    if (createError || !created.user) {
      throw new Error(createError?.message ?? 'Doctor could not be created.');
    }

    await upsertUserProfile(adminClient, {
      id: created.user.id,
      email,
      full_name: fullName,
      role: 'doctor',
      updated_at: new Date().toISOString(),
    });

    const { data: existingHospital, error: existingHospitalError } = await adminClient
      .from('hospitals')
      .select('id')
      .eq('name', hospitalName)
      .maybeSingle();

    if (existingHospitalError) {
      throw new Error(existingHospitalError.message);
    }

    let hospitalId = existingHospital?.id ?? null;

    if (!hospitalId) {
      const { data: hospital, error: hospitalError } = await adminClient
        .from('hospitals')
        .insert({
          name: hospitalName,
          address: 'Not provided',
          city: String(body.hospitalCity ?? 'Not provided'),
        })
        .select('id')
        .single();

      if (hospitalError) {
        throw new Error(hospitalError.message);
      }

      hospitalId = hospital.id;
    }

    const { data: doctor, error: doctorError } = await adminClient
      .from('doctors')
      .upsert(
        {
          user_id: created.user.id,
          hospital_id: hospitalId,
          doctor_name: fullName,
          specialization,
          department: body.department ? String(body.department) : specialization,
          experience_years: Number(body.experienceYears ?? 0),
          qualifications,
          languages: Array.isArray(body.languages) ? body.languages.map(String) : [],
          consultation_fee: Number(body.consultationFee ?? 0),
          bio: body.bio ? String(body.bio) : null,
          profile_photo_url: body.profilePhotoUrl ? String(body.profilePhotoUrl) : null,
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('id')
      .single();

    if (doctorError) {
      throw new Error(doctorError.message);
    }

    const { error: scheduleError } = await adminClient.from('doctor_consultation_schedule').upsert(
      {
        doctor_id: doctor.id,
        consultation_days: consultationDays,
        consultation_time: String(body.consultationTime ?? '09:00-13:00'),
        slot_minutes: Number(body.slotMinutes ?? 30),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'doctor_id' }
    );

    if (scheduleError) {
      console.warn('Doctor schedule creation failed:', scheduleError.message);
    }

    await adminClient.from('activity_logs').insert({
      user_id: requesterData.user.id,
      actor_role: 'admin',
      action: 'doctor_created',
      entity_type: 'doctor',
      entity_id: doctor.id,
      metadata: { created_user_id: created.user.id, email },
    });

    return new Response(JSON.stringify({ userId: created.user.id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function upsertUserProfile(
  adminClient: ReturnType<typeof createClient>,
  profile: {
    id: string;
    email: string;
    full_name: string;
    role: 'patient' | 'doctor' | 'admin' | 'superadmin';
    updated_at: string;
  }
) {
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const { error } = await adminClient.from('users').upsert(profile, { onConflict: 'id' });
    if (!error) {
      return;
    }

    lastError = error;
    await new Promise((resolve) => setTimeout(resolve, attempt * 200));
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'Unable to create the user profile.');
}

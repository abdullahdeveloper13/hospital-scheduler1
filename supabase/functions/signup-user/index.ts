// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Public signup endpoint.
 *
 * SECURITY: only `patient` and `doctor` can be self-registered. Admin and
 * superadmin accounts must be created by an authenticated admin through the
 * create-admin function.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Supabase function environment is missing required keys.');
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const fullName = String(body.fullName ?? '').trim();
    const role = normalizePublicRole(String(body.role ?? 'patient'));

    if (!email || !password || !fullName) {
      throw new Error('Full name, email, and password are required.');
    }

    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }

    await logActivity(adminClient, null, 'signup_attempt', { email, role });

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role,
      },
    });

    if (createError || !created.user) {
      await logActivity(adminClient, null, 'signup_failed', {
        email,
        role,
        error: createError?.message ?? 'Unable to create user',
      });
      throw new Error(createError?.message ?? 'Unable to create user.');
    }

    const { error: userError } = await adminClient.from('users').upsert(
      {
        id: created.user.id,
        email,
        full_name: fullName,
        role,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (userError) {
      await logActivity(adminClient, created.user.id, 'signup_profile_failed', {
        email,
        role,
        error: userError.message,
      });
      throw new Error(userError.message);
    }

    if (role === 'doctor') {
      await createDoctorProfile(adminClient, created.user.id, fullName, body);
    }

    await logActivity(adminClient, created.user.id, 'signed_up', { email, role, source: 'signup-user' });

    return new Response(
      JSON.stringify({
        user: {
          id: created.user.id,
          email,
          user_metadata: { full_name: fullName, role },
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function normalizePublicRole(value: string) {
  return value === 'doctor' ? 'doctor' : 'patient';
}

async function createDoctorProfile(adminClient, userId: string, fullName: string, body: Record<string, unknown>) {
  const specialization = String(body.specialization ?? '').trim();
  if (!specialization) {
    throw new Error('Specialization is required for doctor accounts.');
  }

  let hospitalId = body.hospitalId ? String(body.hospitalId) : null;
  const hospitalName = String(body.hospitalName ?? '').trim();

  if (!hospitalId) {
    if (!hospitalName) {
      throw new Error('Hospital name is required for doctor accounts.');
    }

    const { data: existingHospital, error: existingHospitalError } = await adminClient
      .from('hospitals')
      .select('id')
      .eq('name', hospitalName)
      .maybeSingle();

    if (existingHospitalError) {
      throw new Error(existingHospitalError.message);
    }

    if (existingHospital?.id) {
      hospitalId = existingHospital.id;
    } else {
      const { data: hospital, error: hospitalError } = await adminClient
        .from('hospitals')
        .insert({
          name: hospitalName,
          address: String(body.hospitalAddress ?? 'Not provided'),
          city: String(body.hospitalCity ?? 'Not provided'),
          phone: body.hospitalPhone ? String(body.hospitalPhone) : null,
          email: body.hospitalEmail ? String(body.hospitalEmail) : null,
        })
        .select('id')
        .single();

      if (hospitalError) {
        throw new Error(hospitalError.message);
      }

      hospitalId = hospital.id;
    }
  }

  const qualifications = toStringArray(body.qualifications);
  const languages = toStringArray(body.languages);
  const consultationDays = toStringArray(body.consultationDays);

  const { data: doctor, error: doctorError } = await adminClient
    .from('doctors')
    .upsert(
      {
        user_id: userId,
        hospital_id: hospitalId,
        doctor_name: fullName,
        specialization,
        department: body.department ? String(body.department) : specialization,
        experience_years: Number(body.experienceYears ?? 0),
        qualifications,
        languages,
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

  return doctor.id;
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

async function logActivity(adminClient, userId: string | null, action: string, metadata: Record<string, unknown> = {}) {
  const role = metadata.role === 'doctor' ? 'doctor' : metadata.role === 'patient' ? 'patient' : null;
  const { error } = await adminClient.from('activity_logs').insert({
    user_id: userId,
    actor_role: role,
    action,
    metadata,
  });

  if (error) {
    console.warn('Activity log failed:', error.message);
  }
}

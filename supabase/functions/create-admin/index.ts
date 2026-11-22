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
      throw new Error('You must be signed in as a superadmin.');
    }

    const { data: requesterProfile, error: profileError } = await adminClient
      .from('users')
      .select('role')
      .eq('id', requesterData.user.id)
      .single();

    if (profileError || requesterProfile?.role !== 'superadmin') {
      throw new Error('Only a superadmin can create admins.');
    }

    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const fullName = String(body.fullName ?? '').trim();

    if (!email || !password || !fullName) {
      throw new Error('Full name, email, and password are required.');
    }

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: 'admin',
      },
    });

    if (createError || !created.user) {
      throw new Error(createError?.message ?? 'Admin could not be created.');
    }

    await upsertUserProfile(adminClient, {
      id: created.user.id,
      email,
      full_name: fullName,
      role: 'admin',
      updated_at: new Date().toISOString(),
    });

    await adminClient.from('admins').upsert({
      id: created.user.id,
      email,
      full_name: fullName,
      role: 'admin',
      created_by: requesterData.user.id,
      updated_at: new Date().toISOString(),
    });

    await adminClient.from('activity_logs').insert({
      user_id: requesterData.user.id,
      actor_role: 'superadmin',
      action: 'admin_created',
      entity_type: 'admin',
      entity_id: created.user.id,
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

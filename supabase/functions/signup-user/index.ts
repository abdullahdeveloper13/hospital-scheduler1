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
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Supabase function environment is missing required keys.');
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const fullName = String(body.fullName ?? '').trim();
    const role = normalizeRole(String(body.role ?? 'patient'));

    if (!email || !password || !fullName) {
      throw new Error('Full name, email, and password are required.');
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
      await logActivity(adminClient, null, 'signup_failed', { email, role, error: createError?.message ?? 'Unable to create user' });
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

function normalizeRole(value: string) {
  if (value === 'doctor' || value === 'admin' || value === 'superadmin') {
    return value;
  }
  return 'patient';
}

async function logActivity(
  adminClient: ReturnType<typeof createClient>,
  userId: string | null,
  action: string,
  metadata: Record<string, unknown> = {}
) {
  const { error } = await adminClient.from('user_activity').insert({
    user_id: userId,
    action,
    metadata,
  });

  if (error) {
    throw error;
  }
}

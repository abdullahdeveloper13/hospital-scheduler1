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
    const userId = String(body.userId ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const fullName = String(body.fullName ?? '').trim();
    const role = normalizeRole(String(body.role ?? 'patient'));
    const action = String(body.action ?? 'profile_synced').trim();

    if (!userId || !email || !fullName) {
      throw new Error('User ID, email, and full name are required.');
    }

    await upsertWithRetry(adminClient, {
      id: userId,
      email,
      full_name: fullName,
      role,
      updated_at: new Date().toISOString(),
    });

    await insertActivityWithRetry(adminClient, {
      user_id: userId,
      actor_role: role,
      action,
      metadata: { source: 'client_sync', role },
    });

    return new Response(JSON.stringify({ ok: true }), {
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

function normalizeRole(value: string) {
  if (value === 'doctor' || value === 'admin' || value === 'superadmin') {
    return value;
  }
  return 'patient';
}

async function upsertWithRetry(adminClient: ReturnType<typeof createClient>, profile: Record<string, unknown>) {
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const { error } = await adminClient.from('users').upsert(profile, { onConflict: 'id' });
    if (!error) {
      return;
    }

    lastError = error;
    await sleep(attempt * 250);
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'Unable to sync user profile.');
}

async function insertActivityWithRetry(adminClient: ReturnType<typeof createClient>, activity: Record<string, unknown>) {
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const { error } = await adminClient.from('activity_logs').insert(activity);
    if (!error) {
      return;
    }

    lastError = error;
    await sleep(attempt * 250);
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'Unable to log activity.');
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

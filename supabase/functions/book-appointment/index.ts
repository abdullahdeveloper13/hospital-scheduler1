import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';

serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
    }

    const authorization = req.headers.get('Authorization');
    if (!authorization) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        global: {
          headers: {
            Authorization: authorization,
          },
        },
      }
    );

    const body = await req.json();

    const { data, error } = await supabase.rpc('book_appointment', {
      patient_id: body.patient_id,
      doctor_id: body.doctor_id,
      starts_at: body.starts_at,
      ends_at: body.ends_at,
      notes: body.notes ?? null,
    });

    if (error) {
      await supabase.from('user_activity').insert({
        user_id: body.patient_id ?? null,
        action: 'appointment_failed',
        metadata: { error: error.message, doctor_id: body.doctor_id, starts_at: body.starts_at },
      });
      return new Response(JSON.stringify({ error: error.message }), { status: 400 });
    }

    await supabase.from('user_activity').insert({
      user_id: body.patient_id ?? null,
      action: 'appointment_scheduled',
      metadata: { appointment_id: data, doctor_id: body.doctor_id, starts_at: body.starts_at, ends_at: body.ends_at },
    });

    return new Response(JSON.stringify({ appointmentId: data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Unexpected edge function failure', details: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

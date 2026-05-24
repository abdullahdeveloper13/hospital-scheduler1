import Constants from 'expo-constants';
import { createClient } from '@supabase/supabase-js';

const extra = Constants.expoConfig?.extra ?? {};
const supabaseUrl =
  (process.env.EXPO_PUBLIC_SUPABASE_URL as string | undefined) ?? (extra.supabaseUrl as string | undefined);
const supabaseAnonKey =
  (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY as string | undefined) ??
  (extra.supabaseAnonKey as string | undefined);

export const isSupabaseConfigured =
  !!supabaseUrl &&
  !!supabaseAnonKey &&
  !supabaseAnonKey.includes('YOUR_') &&
  supabaseAnonKey.length > 80;

export const supabaseConfigError =
  'Supabase is not configured. Add your project anon key to EXPO_PUBLIC_SUPABASE_ANON_KEY or app.json expo.extra.supabaseAnonKey.';

if (!isSupabaseConfigured) {
  console.warn(supabaseConfigError);
}

export const supabase = createClient(supabaseUrl ?? 'https://placeholder.supabase.co', supabaseAnonKey ?? 'placeholder', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 2,
    },
  },
});

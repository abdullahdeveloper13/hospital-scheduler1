# Supabase Setup Guide - Hospital Scheduler

## 1. Prerequisites
- Node.js 18+
- Expo CLI (via npx)
- Supabase account

## 2. Install dependencies
```bash
npm install
```

## 3. Configure app credentials
Edit `app.json`:
- `expo.extra.supabaseUrl`
- `expo.extra.supabaseAnonKey`

## 4. Create Supabase project resources
1. Create a new Supabase project.
2. Open SQL editor and run:
   - `supabase/migrations/001_init.sql`
   - `supabase/migrations/002_seed.sql`
3. Create storage bucket:
   - `medical-files` (private recommended for PHI)
4. Enable Realtime for:
   - `appointments`, `messages`, `notifications`, `doctor_availability`

## 5. Deploy Edge Function (optional but recommended)
Using Supabase CLI:
```bash
supabase functions deploy book-appointment
```

## 6. Run the app
```bash
npx expo start
```

## 7. Issues fixed during runtime setup
- Removed invalid NativeWind config plugin from Expo config.
- Replaced invalid metro integration with default Expo metro config.
- Removed missing asset references in app config that blocked startup.
- Verified Metro starts successfully and app is discoverable via QR.

## 8. Recommended version alignment
Expo reported compatibility warnings. For safest production baseline, align versions:
```bash
npx expo install expo-router expo-secure-store react-native react-native-reanimated react-native-screens react-native-safe-area-context react-native-gesture-handler expo-status-bar @types/react
```

## 9. Security checklist
- Keep anon key in app config only, never service role key.
- Enforce all table access with RLS.
- Use Edge Functions for sensitive workflows (payments, admin actions).
- Validate all form inputs with Zod.
- Use signed URLs for sensitive storage files.

## 10. Testing checklist
- Signup with email verification.
- Login/logout and session persistence.
- Book same slot from two clients to verify double-booking prevention.
- Realtime message receive from second device.
- Upload image and validate access policy.

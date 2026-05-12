# Supabase Backend Architecture - Hospital Scheduler

## 1) Why Supabase for this app
- Auth, Postgres, Realtime, Storage, and Edge Functions are unified under one platform.
- Postgres gives strong relational guarantees for medical scheduling workflows.
- Row Level Security (RLS) makes access control enforceable in the database, not just in app code.

## 2) System Architecture
- Client: React Native + Expo Router + TypeScript
- Server state: TanStack Query
- Global UI/session state: Zustand + Secure Store persistence
- Backend: Supabase Auth + PostgreSQL + Realtime + Storage + Edge Functions

Flow:
1. UI triggers action (book slot, send chat, upload file).
2. Service layer validates inputs and calls Supabase APIs.
3. Postgres constraints/RPC enforce business logic.
4. Realtime broadcasts changes to subscribed clients.
5. TanStack Query cache and Zustand state sync UI instantly.

## 3) SQL Schema and Relationships
Implemented in `supabase/migrations/001_init.sql`.

Tables:
- users
- doctors
- hospitals
- doctor_availability
- appointments
- chats
- messages
- notifications
- reviews
- payments

Key relationships:
- appointments.patient_id -> users.id
- appointments.doctor_id -> doctors.id
- doctors.user_id -> users.id
- doctors.hospital_id -> hospitals.id
- reviews.patient_id -> users.id
- reviews.doctor_id -> doctors.id

Why relationships matter:
- They guarantee referential integrity (no orphan appointments/messages).
- They make analytics and joins reliable at scale.

## 4) Auth Flow (Supabase Auth)
Services: `services/supabaseAuthService.ts`

Why needed:
- Strong session management and role-aware access control.

How it works:
1. Sign up creates auth user with metadata (`role`, `full_name`).
2. Email verification ensures account ownership.
3. Sign in returns access/refresh tokens.
4. Session is persisted securely and auto-refreshed.

Supabase services used:
- Auth: `signUp`, `signInWithPassword`, `resetPasswordForEmail`, `getSession`.

Security:
- Passwords never handled manually; Supabase stores hashes.
- Session refresh is automatic.
- Role checks are enforced by RLS policies.

## 5) Appointment Booking Transaction Logic
Files:
- RPC: `public.book_appointment` in `supabase/migrations/001_init.sql`
- Client call: `services/supabaseAppointmentService.ts`

Why needed:
- Two users can tap the same slot nearly at once. Without transactional logic, double booking can occur.

How it works:
1. Client calls RPC `book_appointment`.
2. Function inserts appointment.
3. Function atomically marks corresponding availability row unavailable.
4. If no availability row is updated, function raises `Selected slot is no longer available`.
5. Unique indexes on `(doctor_id, starts_at)` and `(patient_id, starts_at)` reject conflicts.

Supabase services used:
- PostgreSQL function (RPC)
- Postgres unique partial indexes

Security:
- RLS restricts insert/update/read to valid participants.
- SQL parameters avoid injection patterns.

Scalability:
- Constraints are O(log n) on indexed columns.
- RPC minimizes round trips for high concurrency windows.

## 6) Realtime and Chat Synchronization
Files:
- `services/supabaseChatService.ts`

Why needed:
- Chat needs live updates and typing/read interactions.

How it works:
1. `sendMessage` inserts into `messages`.
2. Clients subscribe using `postgres_changes` filtered by `chat_id`.
3. New inserts stream immediately to active users.

Supabase services used:
- Realtime channels
- Postgres change feed

Security:
- RLS on `messages` only permits participants of chat.
- Insert check ensures `sender_id = auth.uid()`.

State + optimistic updates:
- UI can push optimistic message locally while insert is in flight.
- On success/realtime event, reconcile by message id.

## 7) Notifications Logic
Current implementation:
- In-app notifications table with RLS (`notifications`).
- Expo push channel integration scaffold in app layer.

Recommended production trigger:
- Use Edge Functions + Postgres triggers to dispatch push on insert/update events.

Why needed:
- Appointment reminders, status changes, payment updates.

Security:
- Read policy: only recipient user can read notifications.
- Insert from trusted backend path (Edge Function/service role).

## 8) Storage and Secure Uploads
File:
- `services/supabaseStorageService.ts`

How it works:
1. Convert local URI to blob.
2. Upload to `medical-files` bucket path per user.
3. Return public URL (or signed URL strategy for stricter privacy).

Security:
- Use bucket policies + MIME checks + size checks.
- For medical documents, prefer private bucket + signed URL.

## 9) RLS Policy Explanation
Defined in `supabase/migrations/001_init.sql`.

Core ideas:
- Users can only read/update their own profile.
- Appointments are visible to patient, assigned doctor, or admin.
- Messages/chats are visible to participants only.
- Reviews are public read, patient-controlled create.

Why RLS is critical:
- Prevents accidental overexposure if client filters are bypassed.
- Enforced at DB engine level on every query.

## 10) State Management and Caching
- TanStack Query handles server state lifecycle (stale time, retries, cache invalidation).
- Zustand handles session and UI state (dark mode + current user snapshot).

Why split state this way:
- Server data and local UI concerns scale differently.
- Query cache avoids redundant API requests and supports optimistic updates.

Offline behavior:
- Query cache and retries improve resilience.
- Mutations can be retried on connectivity restoration.

## 11) API/Service Layer Architecture
- Route/UI never calls Supabase SDK directly.
- `services/*` contains all data access and business calls.

Benefits:
- Easier testability and mocking.
- Security-sensitive logic centralized.
- Easier migration path if backend evolves.

## 12) Indexing and Query Performance
Indexes in migration:
- `idx_doctors_specialization`
- `idx_appointments_patient`
- `idx_appointments_doctor`
- `idx_messages_chat_created`
- `idx_notifications_user_created`

Why these matter:
- They keep list screens and chat timelines fast as data grows.

## 13) Edge Functions
File:
- `supabase/functions/book-appointment/index.ts`

Why needed:
- Encapsulate business operations requiring privileged context.
- Integrate with third-party APIs (Stripe, notification providers) without exposing secrets.

## 14) Error Handling Strategy
- Services throw normalized errors.
- UI catches and shows safe, user-friendly feedback.
- DB constraints return deterministic errors for booking conflicts.

## 15) Scalability Roadmap
- Partition messages/notifications by time for very large deployments.
- Add background jobs for reminder fan-out.
- Add read replicas for analytics-heavy admin dashboards.
- Add edge caching for doctor search endpoints.

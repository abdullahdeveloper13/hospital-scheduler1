# Hospital Appointment Scheduler - Complete Backend Architecture Guide

## Table of Contents
1. [System Overview](#system-overview)
2. [Authentication System](#authentication-system)
3. [Appointment Booking Logic](#appointment-booking-logic)
4. [Real-Time Chat System](#real-time-chat-system)
5. [Push Notifications](#push-notifications)
6. [Database Schema](#database-schema)
7. [Security Architecture](#security-architecture)
8. [State Management](#state-management)
9. [API Layer](#api-layer)
10. [Performance Optimization](#performance-optimization)

---

## System Overview

### What is This App?
A production-ready Hospital Appointment Scheduler that connects patients with doctors for:
- Appointment booking with real-time slot availability
- Video consultations
- Doctor-patient chat
- Payment processing
- Medical history management

### Technology Stack
- **Frontend**: React Native + Expo Router (Cross-platform)
- **State Management**: Zustand (Simple, performant)
- **Backend**: Firebase (Firestore, Auth, Storage, Cloud Messaging)
- **API Client**: Axios with React Query
- **Form Validation**: React Hook Form + Zod
- **UI Styling**: NativeWind (Tailwind CSS for React Native)
- **Real-time**: Firestore listeners (WebSocket)
- **Push Notifications**: Firebase Cloud Messaging (FCM)

### Architecture Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                    MOBILE APP LAYER                         │
│  React Native Components + React Navigation                │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ├── Services Layer
                       │   ├── authService.ts
                       │   ├── appointmentService.ts
                       │   ├── chatService.ts
                       │   └── notificationService.ts
                       │
                       ├── State Management
                       │   └── useAppStore.ts (Zustand)
                       │
                       └── Firebase SDK
                           ├── Firestore (NoSQL Database)
                           ├── Auth (Authentication)
                           ├── Storage (Image/Document)
                           └── Cloud Messaging (Push)
```

---

## Authentication System

### Architecture
Authentication uses a two-layer approach:
1. **Firebase Auth**: Handles password hashing and JWT token generation
2. **Firestore**: Stores user profiles and role-based data

### Why Two Layers?

**Firebase Auth**:
- ✅ Manages passwords securely
- ✅ Generates JWT tokens
- ✅ Handles session management
- ❌ Limited to basic user data

**Firestore**:
- ✅ Stores user roles (patient, doctor, admin)
- ✅ Stores profile information (name, phone, specialization)
- ✅ Enables complex queries (find doctors by specialization)
- ✅ Real-time synchronization

### Sign-Up Flow

```
User submits: { email, password, name, phone, role }
                            ↓
    ┌───────────────────────────────────────────┐
    │ CREATE FIREBASE AUTH USER                  │
    │ - Firebase hashes password with bcrypt     │
    │ - Generates unique UID                      │
    │ - Creates auth session                      │
    └───────────────────────────────────────────┘
                            ↓
    ┌───────────────────────────────────────────┐
    │ CREATE FIRESTORE USER DOCUMENT             │
    │ - Store in /users/{uid}                    │
    │ - Save role, name, phone, etc.             │
    │ - This enables role-based queries          │
    └───────────────────────────────────────────┘
                            ↓
    ┌───────────────────────────────────────────┐
    │ CREATE ROLE-SPECIFIC DOCUMENTS             │
    │ If patient: /users/{uid}/patientData       │
    │ If doctor: /doctors/{uid}                  │
    │ - Stores specialized fields                │
    │ - Indexes for fast queries                 │
    └───────────────────────────────────────────┘
                            ↓
    ┌───────────────────────────────────────────┐
    │ STORE AUTH TOKEN SECURELY                  │
    │ - Save JWT in Expo Secure Store            │
    │ - Only accessible in app (encrypted)       │
    │ - Survives app restart                     │
    └───────────────────────────────────────────┘
                            ↓
                    User authenticated!
```

### Backend Logic: signUpService

```typescript
// WHY THIS VALIDATION?
- Prevents duplicate emails (Firebase checks)
- Weak passwords rejected (security requirement)
- Invalid email format rejected (data quality)

// WHY SEPARATE DOCUMENTS?
- /users/{id} - Used for auth and general profile
- /doctors/{id} - Used for doctor-specific queries
- Separation allows indexing for fast queries:
  Example: Find all cardiologists in NYC
  Query: WHERE specialization = "Cardiology" AND city = "NYC"
  This is impossible without /doctors collection

// WHY SECURE TOKEN STORAGE?
- JWT token sent with every API call
- Needs secure storage (not localStorage)
- Expo Secure Store uses device keychain
- Prevents token theft via malware
```

### Persistent Login

```
App starts
    ↓
┌─────────────────────────────────────────────┐
│ Check Secure Storage for existing JWT       │
└─────────────────────────────────────────────┘
    ↓
Firebase Auth checks if token is valid
    ↓
YES → Fetch user profile from Firestore
      Restore app state
      Show Home Screen
    ↓
NO  → Clear storage
      Show Login Screen
```

**Backend Logic**:
- Firebase SDK automatically manages token refresh
- If token expires (1 hour), refresh token is used
- All happens transparently
- User doesn't need to re-login

---

## Appointment Booking Logic

### The Double-Booking Problem

**Scenario**: 
- Doctor has 2:00 PM slot available
- 2 patients try to book simultaneously
- Only 1 should get the slot
- Other should get error "slot unavailable"

**Without Transactions** (WRONG ❌):
```
Patient A: Check if 2:00 PM slot available? YES
Patient B: Check if 2:00 PM slot available? YES
Patient A: Create appointment at 2:00 PM ✓
Patient B: Create appointment at 2:00 PM ✓  ← DOUBLE BOOKED!
```

**With Firestore Transactions** (RIGHT ✅):
```
Patient A: START TRANSACTION
           Read slot (available=true)
           Update slot (available=false)
           Create appointment
           COMMIT ✓
           
Patient B: START TRANSACTION
           Read slot (available=false)  ← Sees A's change!
           ABORT - Can't book this slot
           Error: "Slot no longer available"
```

### Why Transactions?

1. **Atomic**: All or nothing - can't have partial state
2. **Isolated**: Reads see all previous committed writes
3. **Conflict Detection**: Automatic if data changes
4. **No Manual Locking**: Database handles concurrency

### Backend Logic: bookAppointmentService

```typescript
// STEP 1: Validate Inputs
- Time slot exists? 
- Slot belongs to doctor?
- Doctor available at this time?

// STEP 2: Start Firestore Transaction
- Atomic operation - database handles everything
- Either all steps succeed or ALL rollback

// STEP 3: Read Slot Inside Transaction
- Must read AFTER transaction starts
- Ensures we see latest data
- If another patient already booked: read returns different state

// STEP 4: Check if Still Available
if (timeSlot.isAvailable === false) {
  throw "Another patient booked this"
  // Transaction automatically aborts
}

// STEP 5: Update Multiple Documents Atomically
- Update timeSlot: available = false, appointmentId = newId
- Create appointment: with all details
- Update patient: add appointment ID
- Update doctor: increment appointment count, earnings
ALL TOGETHER - if any fails, all rollback

// STEP 6: Return Appointment
- Frontend receives confirmation
- Real-time listener triggers on receiver's device
- Other patients see slot as booked
```

### Real-Time Slot Updates

```
Doctor's Schedule Management:
- Doctor adds 10 new slots for next week
- Slots stored in /doctors/{doctorId}/timeSlots collection
- Real-time listener on patient device fires
- Patient sees new slots immediately (no refresh needed)

Patient Booking Slot:
- Patient books 2:00 PM slot
- Frontend updates show "2:00 PM - BOOKED"
- Other patients see same thing in real-time
```

### Conflict Resolution

```
What happens if booking fails?

Frontend receives error:
  "Time slot no longer available"
  
Show user options:
  1. Refresh and see updated slots ← Real-time listener
  2. Select different slot
  3. Cancel booking
  
Never show "slot not found" - always show available slots
```

---

## Real-Time Chat System

### Architecture

The chat system uses Firestore's real-time listeners to enable:
- Instant message delivery
- Typing indicators
- Read receipts
- No polling needed (WebSocket-based)

### Chat Document Structure

```
/chats/{chatId}
├── participantIds: ["patientId", "doctorId"]
├── patientId: string
├── doctorId: string
├── lastMessage: { id, content, senderId }
├── lastMessageTime: timestamp
├── unreadCount: number (for receiver)
└── /messages/{messageId}
    ├── senderId: string
    ├── content: string
    ├── type: "text" | "image" | "document"
    ├── status: "sending" | "sent" | "delivered" | "read"
    ├── createdAt: timestamp
    └── updatedAt: timestamp
```

### Message Flow

```
User taps "Send Message"
    ↓
┌─────────────────────────────────────────────────────┐
│ FRONTEND OPTIMISTIC UPDATE                          │
│ 1. Create message object with status="sending"       │
│ 2. Add to messages array immediately                 │
│ 3. Show in UI with loading spinner                  │
└─────────────────────────────────────────────────────┘
    ↓ (While sending)
┌─────────────────────────────────────────────────────┐
│ SEND TO FIRESTORE                                   │
│ 1. Create document in /chats/{id}/messages           │
│ 2. Update chat's lastMessage                        │
│ 3. Increment receiver's unreadCount                 │
└─────────────────────────────────────────────────────┘
    ↓ (On success)
┌─────────────────────────────────────────────────────┐
│ UPDATE MESSAGE STATUS                               │
│ 1. Set status="sent"                                │
│ 2. Update createdAt with server timestamp           │
│ 3. Show checkmark in UI                             │
└─────────────────────────────────────────────────────┘
    ↓ (Receiver's device)
┌─────────────────────────────────────────────────────┐
│ REAL-TIME LISTENER FIRES                            │
│ 1. Firestore sends new message via WebSocket        │
│ 2. Frontend listener callback triggered             │
│ 3. Message appears in receiver's chat               │
│ 4. UI updates automatically                         │
└─────────────────────────────────────────────────────┘
    ↓ (When receiver opens chat)
┌─────────────────────────────────────────────────────┐
│ MARK AS READ                                        │
│ 1. Update message status="read"                     │
│ 2. Decrement unreadCount                            │
│ 3. Sender sees read receipt                         │
└─────────────────────────────────────────────────────┘
```

### Backend Logic: setupMessageListener

```typescript
// WHY REAL-TIME LISTENERS?
- Firestore establishes WebSocket connection
- Messages streamed to client instantly
- No polling (no wasted requests)
- Automatic reconnection on network change
- Offline-first (local cache queried first)

// HOW IT WORKS
1. App mounts Chat Screen
2. setupMessageListener(chatId) called
3. Firestore sends:
   - Initial batch of messages (from cache if offline)
   - Listen for new messages in background
4. Any new message triggers callback
5. Frontend updates UI
6. User sees message in real-time

// ORDERING
- Ordered by createdAt timestamp
- Maintains FIFO (First In, First Out) message order
- Newest messages last (scroll to bottom)

// PAGINATION
- Loads last 100 messages
- User scrolls up → load older messages
- Prevents loading 10,000 messages at once

// CLEANUP
- When chat screen closes: unsubscribe
- Closes WebSocket connection
- Saves battery and bandwidth
```

### Typing Indicators

```
User starts typing:
    ↓
updateTypingIndicator(chatId, userId, isTyping=true)
    ↓
Create/update /chats/{chatId}/typingIndicators/{userId}
with timestamp
    ↓
Receiver's device has listener on typingIndicators
    ↓
Sees "User is typing..."
    ↓
User stops typing (3 second timeout):
    ↓
Status expires after 3 seconds
    ↓
"User is typing..." disappears
```

---

## Push Notifications

### Types of Notifications

1. **Push Notifications** (sent from backend)
   - Sent via FCM (Firebase Cloud Messaging)
   - Wakes device even if app closed
   - Example: Appointment reminder

2. **Local Notifications** (generated on device)
   - Scheduled locally
   - Works without network
   - Example: "Don't forget appointment in 1 hour"

3. **In-App Notifications** (toast messages)
   - Show while app is open
   - Example: "New message from Dr. Smith"

### Notification Flow

```
Event Triggered (e.g., appointment booked)
    ↓
┌──────────────────────────────────┐
│ Cloud Function triggered         │
│ (runs on Firebase servers)       │
└──────────────────────────────────┘
    ↓
Query: Get patient's FCM token
    ↓
Send FCM message to device
    ↓
Device receives (app running or closed)
    ↓
┌──────────────────────────────────┐
│ IF APP CLOSED                    │
│ Show system notification         │
│ User can tap to open             │
└──────────────────────────────────┘
                ↓
        ┌───────────────────────┐
        │ IF APP OPEN           │
        │ Show in-app alert     │
        │ + Toast notification  │
        └───────────────────────┘
    ↓
User taps notification
    ↓
App navigates to relevant screen
    ↓
Notification marked as read
```

### Backend Logic: initializeNotificationsService

```typescript
// STEP 1: Request Permissions
- First time: Show OS permission dialog
- "Allow notifications?" Yes/No
- User must grant permission

// STEP 2: Get FCM Token
- Unique identifier for this device
- Changes every ~6 months
- Stored in Firestore user document

// STEP 3: Store Token
- Save in /users/{userId} document
- Backend uses this to send push messages
- Updated on app startup

// STEP 4: Setup Handlers
- Foreground: Handle while app open
- Response: Handle when notification tapped
- Background: Handle while app closed
```

### Appointment Reminders

```
Appointment Booked
    ↓
Schedule reminder notifications:
    ├── 24 hours before: "Appointment tomorrow at 2 PM"
    └── 1 hour before: "Appointment in 1 hour"
    ↓
Scheduled as local notifications
    ↓
At scheduled time: OS triggers notification
    ↓
Device shows notification
    ↓
User taps → Navigate to appointment details
    ↓
After appointment: Notification cleared
```

---

## Database Schema

### Collections Overview

```
Firestore Database Structure:

┌── users/
│   ├── {patientId}
│   │   ├── id: string
│   │   ├── email: string
│   │   ├── name: string
│   │   ├── role: "patient"
│   │   ├── phone: string
│   │   ├── profileImage: string (URL)
│   │   ├── notificationToken: string (FCM)
│   │   ├── createdAt: timestamp
│   │   └── patientData/
│   │       └── profile
│   │           ├── dateOfBirth: string
│   │           ├── gender: string
│   │           ├── bloodType: string
│   │           ├── allergies: string[]
│   │           └── medicalHistory: string[]
│   │
│   └── {doctorId}
│       ├── id: string
│       ├── email: string
│       ├── name: string
│       ├── role: "doctor"
│       └── ...
│
├── doctors/
│   ├── {doctorId}
│   │   ├── id: string
│   │   ├── specialization: string
│   │   ├── experience: number (years)
│   │   ├── qualifications: string[]
│   │   ├── consultationFee: number
│   │   ├── rating: number (0-5)
│   │   ├── totalReviews: number
│   │   ├── hospitalId: string
│   │   ├── createdAt: timestamp
│   │   └── timeSlots/  ← Subcollection
│   │       └── {slotId}
│   │           ├── startTime: timestamp
│   │           ├── endTime: timestamp
│   │           ├── isAvailable: boolean
│   │           └── appointmentId: string (if booked)
│   │
│   └── ...
│
├── appointments/
│   ├── {appointmentId}
│   │   ├── id: string
│   │   ├── patientId: string (indexed)
│   │   ├── doctorId: string (indexed)
│   │   ├── hospitalId: string
│   │   ├── appointmentDate: timestamp (indexed)
│   │   ├── status: "scheduled" | "confirmed" | "completed" | "cancelled"
│   │   ├── consultationType: "in-person" | "video-call"
│   │   ├── reason: string
│   │   ├── createdAt: timestamp
│   │   ├── updatedAt: timestamp
│   │   └── prescriptions/ ← Subcollection
│   │       └── {prescriptionId}
│   │           ├── medication: string
│   │           ├── dosage: string
│   │           ├── frequency: string
│   │           └── issuedBy: string (doctor ID)
│   │
│   └── ...
│
├── chats/
│   ├── {chatId}
│   │   ├── participantIds: [patientId, doctorId]
│   │   ├── patientId: string (indexed)
│   │   ├── doctorId: string (indexed)
│   │   ├── lastMessage: object
│   │   ├── lastMessageTime: timestamp
│   │   ├── unreadCount: number
│   │   ├── createdAt: timestamp
│   │   ├── messages/ ← Subcollection (ordered by timestamp)
│   │   │   └── {messageId}
│   │   │       ├── senderId: string
│   │   │       ├── content: string
│   │   │       ├── type: "text" | "image" | "document"
│   │   │       ├── status: "sending" | "sent" | "delivered" | "read"
│   │   │       ├── createdAt: timestamp
│   │   │       └── mediaUrl: string
│   │   │
│   │   └── typingIndicators/
│   │       └── {userId}
│   │           ├── isTyping: boolean
│   │           └── timestamp: timestamp
│   │
│   └── ...
│
├── notifications/
│   ├── {notificationId}
│   │   ├── userId: string (indexed)
│   │   ├── type: "appointment_confirmed" | "new_message" | ...
│   │   ├── title: string
│   │   ├── body: string
│   │   ├── data: object (appointmentId, chatId, etc.)
│   │   ├── isRead: boolean
│   │   ├── createdAt: timestamp
│   │   └── expiresAt: timestamp (TTL - auto-delete after 30 days)
│   │
│   └── ...
│
├── reviews/
│   ├── {reviewId}
│   │   ├── appointmentId: string (unique - one review per appointment)
│   │   ├── patientId: string
│   │   ├── doctorId: string
│   │   ├── rating: number (1-5)
│   │   ├── comment: string
│   │   ├── createdAt: timestamp
│   │   └── helpfulCount: number
│   │
│   └── ...
│
├── payments/
│   ├── {paymentId}
│   │   ├── appointmentId: string
│   │   ├── patientId: string
│   │   ├── doctorId: string
│   │   ├── amount: number
│   │   ├── status: "pending" | "completed" | "failed"
│   │   ├── transactionId: string (Stripe)
│   │   ├── createdAt: timestamp
│   │   └── updatedAt: timestamp
│   │
│   └── ...
│
└── hospitals/
    ├── {hospitalId}
    │   ├── id: string
    │   ├── name: string
    │   ├── address: string
    │   ├── city: string
    │   ├── latitude: number
    │   ├── longitude: number
    │   ├── rating: number
    │   ├── departments: string[]
    │   └── facilities: string[]
    │
    └── ...
```

### Why This Structure?

**Subcollections** (`/doctors/{id}/timeSlots`):
- Keep related data together
- Enable efficient queries
- Auto-delete when parent deleted
- Unlimited nesting

**Indexed Fields**:
- `appointmentDate`: Fast queries by date range
- `patientId`: Get all patient's appointments
- `doctorId`: Get all doctor's appointments
- `isAvailable`: Get available slots quickly

**No Normalization**:
- Denormalize doctor info in appointments
- Avoid N+1 queries
- Example: No need to fetch doctor separately

**TTL (Time To Live)**:
- Notifications auto-deleted after 30 days
- Keeps database small
- Set in Firestore settings

---

## Security Architecture

### Firestore Security Rules

The rules file (firebase/firestore.rules) implements comprehensive security:

#### Read Rules (Allow read if):
```
- Owner (user accessing own data)
  Examples: 
  - Patient views own appointments
  - Doctor views own profile

- Doctor-Patient relationship
  Example: Doctor can see appointment with their patient
  
- Admin access
  Example: Admin can view all data for moderation
  
- Public data
  Example: Doctor profiles visible to all patients
```

#### Write Rules (Allow write if):
```
- Owner (user modifying own data)
  Example: Patient updates profile

- Role-based (doctor-only, admin-only)
  Example: Only doctors can add time slots
  
- Data validation
  Example: Email must be string, role must be valid
  
- Constraints
  Example: Can't create appointment in past
```

#### Example Security Rule:

```
// Only patient and their doctor can read appointment
allow read: if request.auth.uid == resource.data.patientId ||
               request.auth.uid == resource.data.doctorId ||
               isAdmin()

// Only patient can book appointments
allow create: if request.auth.uid == request.resource.data.patientId &&
                 request.auth.token.role == 'patient'
```

### Data Protection

**Encryption in Transit**:
- All Firebase connections use SSL/TLS
- Data encrypted while traveling to server

**Encryption at Rest**:
- Firebase automatically encrypts data on servers
- Multiple data center redundancy
- Regular backups

**Token Security**:
- JWT tokens stored in Expo Secure Store
- Encrypted using device's secure storage
- Not readable by malicious apps

**No Passwords Stored**:
- Passwords never reach app (Firebase handles)
- Only Firebase sees password (hashed with bcrypt)
- App never stores password

### Input Validation & Sanitization

```typescript
// Frontend validation (UX)
- Email format validation
- Phone format validation
- Password strength validation
- Text field length limits

// Backend validation (Security)
- Firestore rules validate all data
- Type checking (string, number, timestamp)
- Enum validation (role must be "patient" | "doctor" | "admin")
- Range validation (rating 1-5, fee > 0)
- Uniqueness validation (one review per appointment)

// Example:
User sends: { name: 100 }  // Should be string

Frontend: Input field only accepts text ✓
Backend (Firestore rules): 
  if (request.resource.data.name is string) → ALLOW
  else → DENY
```

---

## State Management

### Zustand Architecture

**Why Zustand over Redux?**

| Feature | Zustand | Redux |
|---------|---------|-------|
| Boilerplate | Minimal | Lots |
| Learning Curve | Easy | Medium |
| Performance | Excellent | Good |
| Bundle Size | 2KB | 16KB |
| DevTools | Yes | Yes |

**Zustand Store Structure**:

```typescript
useAppStore = {
  // Authentication
  user: User | null
  authLoading: LoadingState
  authError: string | null
  setUser: (user) => void
  
  // Appointments
  appointments: Appointment[]
  appointmentLoading: LoadingState
  setAppointments: (appointments) => void
  
  // Chat
  chats: Chat[]
  messages: Message[]
  chatLoading: LoadingState
  setMessages: (messages) => void
  
  // Notifications
  notifications: Notification[]
  unreadCount: number
  addNotification: (notification) => void
  
  // UI
  darkMode: boolean
  toggleDarkMode: () => void
  globalError: string | null
  setGlobalError: (error) => void
}
```

### Store Persistence

```typescript
// Persisted to AsyncStorage:
- user (for instant login on app restart)
- isAuthenticated (check auth status quickly)
- darkMode (remember user's theme preference)

// Not persisted (sensitive data):
- authToken (store in Secure Store instead)
- currentChat (fetched fresh from Firestore)
- messages (fetched via real-time listeners)
```

### Data Flow

```
Component (UI Layer)
    ↓
Calls Hook: useAppointments(userId)
    ↓
Hook calls Service: appointmentService.getAppointments()
    ↓
Service queries Firestore
    ↓
Returns: Appointment[]
    ↓
Hook updates Store: setAppointments(data)
    ↓
Zustand notifies all subscribers
    ↓
Component re-renders with new data
```

---

## API Layer

### Service Pattern

Each service handles one domain:

**authService.ts**:
```typescript
- signUpService
- loginService
- logoutService
- forgotPasswordService
- verifyAuthTokenService
```

**appointmentService.ts**:
```typescript
- bookAppointmentService
- getAvailableSlotsService
- rescheduleAppointmentService
- cancelAppointmentService
```

**chatService.ts**:
```typescript
- sendMessageService
- setupMessageListener
- markMessageAsReadService
- updateTypingIndicatorService
```

**notificationService.ts**:
```typescript
- initializeNotificationsService
- storeNotificationService
- scheduleAppointmentReminderService
```

### Error Handling Pattern

```typescript
try {
  // Attempt operation
  const result = await service()
  
  // Success - update state
  setLoading('success')
  return result
  
} catch (error) {
  // Log error for debugging
  console.error('Operation failed:', error)
  
  // Show to user
  setError(error.message)
  setLoading('error')
  
  // Re-throw for component handling
  throw error
}
```

### Loading States

```typescript
// 4 states for each operation
type LoadingState = 'idle' | 'loading' | 'success' | 'error'

Component shows:
- 'idle': Initially
- 'loading': Spinner
- 'success': Data displayed
- 'error': Error message with retry
```

---

## Performance Optimization

### 1. Lazy Loading

```typescript
// Code splitting with React.lazy()
const AppointmentsScreen = React.lazy(
  () => import('./AppointmentsScreen')
)

// Only downloaded when navigated to
// Reduces initial app bundle size
```

### 2. Pagination

```typescript
// Instead of:
GET /appointments → returns 10,000 items ❌

// Do:
GET /appointments?page=1&limit=20 → returns 20 items ✓
GET /appointments?page=2&limit=20 → returns next 20 ✓

Benefits:
- Faster initial load
- Less network usage
- Less memory
- Better scrolling performance
```

### 3. Memoization

```typescript
// Prevent unnecessary re-renders
const MyComponent = React.memo(({ user }) => {
  return <Text>{user.name}</Text>
})

// Only re-renders if user prop changes
```

### 4. React Query Caching

```typescript
// Automatic caching
const { data: appointments } = useQuery(
  ['appointments', userId],
  () => getAppointments(userId),
  { staleTime: 5 * 60 * 1000 } // 5 minutes
)

// First call: Queries Firestore
// Second call within 5 min: Returns cache (instant)
// After 5 min: Queries again
```

### 5. Firestore Query Optimization

```typescript
// Inefficient ❌
db.collection('appointments').get()
// Gets ALL appointments for ALL users

// Efficient ✓
db.collection('appointments')
  .where('patientId', '==', userId)
  .where('status', '==', 'confirmed')
  .limit(10)
// Gets only relevant appointments, limited

// Requirements:
- Create composite index: (patientId, status, appointmentDate)
- Firestore auto-suggests when needed
```

### 6. Image Optimization

```typescript
// Problem: 5MB image takes seconds to load

// Solution:
1. Compress before upload (800x800px)
2. Cache after download
3. Show placeholder while loading
4. Use progressive loading

<Image
  source={{ uri: imageUrl }}
  cacheControl="max-age=604800"  // Cache 1 week
  placeholder={require('./placeholder.png')}
  progressiveRenderingEnabled
/>
```

### 7. Skeleton Loaders

```typescript
// Instead of:
Show nothing while loading ❌
[Long loading time looks broken]

// Do:
Show skeleton layout ✓
[Looks like content loading, better UX]

Example:
┌─────────────┐
│ ████████░░░ │  ← Skeleton
│ ████░░░░░░░ │     (similar layout)
└─────────────┘
```

### 8. Efficient State Updates

```typescript
// Problem: Update entire state
const appointments = [...state.appointments]
appointments[index] = newAppointment
setState({ ...state, appointments })
// All subscribers re-render

// Solution: Update only relevant subscribers
useAppointments() → only re-renders if appointments changed
useChats() → doesn't re-render for appointments change

// Zustand uses selectors:
const appointments = useAppStore((state) => state.appointments)
// Subscribes only to appointments
```

---

## Setup Instructions

### 1. Environment Setup

```bash
# Install Node.js 16+
# Install Expo CLI
npm install -g expo-cli

# Clone repository
git clone <repo-url>
cd hospital-scheduler

# Install dependencies
npm install
```

### 2. Firebase Configuration

```bash
# Create Firebase Project
1. Go to console.firebase.google.com
2. Create new project
3. Enable: Authentication, Firestore, Storage, Cloud Messaging

# Add credentials to app.json
Replace:
- YOUR_FIREBASE_API_KEY
- YOUR_FIREBASE_AUTH_DOMAIN
- YOUR_FIREBASE_PROJECT_ID
- YOUR_FIREBASE_STORAGE_BUCKET
- YOUR_FIREBASE_MESSAGING_SENDER_ID
- YOUR_FIREBASE_APP_ID
```

### 3. Firestore Rules

```bash
# Deploy security rules
firebase deploy --only firestore:rules
```

### 4. Run App

```bash
# Web
npm run web

# Android
npm run android

# iOS
npm run ios
```

---

## Conclusion

This Hospital Appointment Scheduler demonstrates production-grade engineering practices:

✅ **Secure** - Firebase security rules, encrypted storage
✅ **Scalable** - Firestore handles millions of concurrent users
✅ **Real-Time** - WebSocket-based instant updates
✅ **Offline-First** - Works without internet connection
✅ **High Performance** - Optimized queries and caching
✅ **User-Friendly** - Smooth UX with loading states
✅ **Maintainable** - Clean architecture and documentation

Ready for production deployment!

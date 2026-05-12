# Hospital Appointment Scheduler

A production-ready mobile app for booking doctor appointments, real-time consultation, and medical record management. Built with React Native, Expo, and Firebase.

## ⚡ Key Features

### 👥 Authentication & User Management
- ✅ Email/Password authentication with role-based access
- ✅ Three roles: Patient, Doctor, Admin
- ✅ Persistent login with secure token storage
- ✅ Password reset functionality

### 📅 Appointment System
- ✅ Real-time slot availability checking
- ✅ Double-booking prevention (atomic Firestore transactions)
- ✅ Calendar-based booking interface
- ✅ Appointment history and status tracking
- ✅ Reschedule and cancel with business logic
- ✅ Payment integration ready

### 👨‍⚕️ Doctor Discovery
- ✅ Search doctors by specialization
- ✅ Filter by rating, fees, location
- ✅ View doctor profiles with experience
- ✅ Doctor reviews and ratings system
- ✅ Nearby hospitals with distance calculation

### 💬 Real-Time Chat
- ✅ Instant messaging between patient and doctor
- ✅ Typing indicators
- ✅ Read receipts
- ✅ Image/document sharing capability
- ✅ Message history with pagination

### 🔔 Notifications
- ✅ Push notifications (Firebase Cloud Messaging)
- ✅ Appointment reminders (24h and 1h before)
- ✅ Message notifications
- ✅ In-app notification center
- ✅ Notification history

### 💳 Payments
- ✅ Stripe payment integration structure
- ✅ Payment status tracking
- ✅ Invoice management
- ✅ Refund capability

### 👤 User Profile
- ✅ Profile picture upload
- ✅ Medical history management
- ✅ Emergency contact information
- ✅ Preferences and settings
- ✅ Account management

### 🌙 Premium UI/UX
- ✅ Dark mode support
- ✅ Smooth animations with Reanimated
- ✅ Skeleton loaders for perceived performance
- ✅ Responsive layouts
- ✅ Modern design system with Tailwind CSS

---

## 🏗️ Architecture

### Project Structure

```
hospital-scheduler/
├── app/                          # Expo Router pages
│   ├── _layout.tsx              # Root layout
│   ├── index.tsx                # Home screen
│   ├── auth/
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   └── forgot-password.tsx
│   ├── appointments/
│   │   ├── index.tsx
│   │   ├── [id].tsx             # Appointment details
│   │   └── book.tsx
│   ├── doctors/
│   │   ├── index.tsx
│   │   └── [id].tsx             # Doctor profile
│   ├── chat/
│   │   ├── index.tsx            # Chat list
│   │   └── [id].tsx             # Chat conversation
│   └── profile/
│       └── index.tsx
│
├── components/                   # Reusable UI components
│   ├── screens/                 # Full-screen components
│   │   ├── auth/
│   │   ├── appointments/
│   │   ├── doctors/
│   │   ├── chat/
│   │   └── profile/
│   ├── common/                  # Shared components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Header.tsx
│   │   └── ...
│   └── sections/                # Feature sections
│       ├── AppointmentCard.tsx
│       ├── DoctorCard.tsx
│       └── ...
│
├── services/                     # Backend service layer
│   ├── authService.ts           # Firebase Auth logic
│   ├── appointmentService.ts    # Booking logic
│   ├── chatService.ts           # Real-time chat
│   ├── notificationService.ts   # Notifications
│   └── doctorService.ts         # Doctor data
│
├── firebase/                     # Firebase configuration
│   ├── config.ts                # Firebase init
│   └── firestore.rules          # Security rules
│
├── store/                        # Global state (Zustand)
│   └── useAppStore.ts           # App state management
│
├── hooks/                        # Custom React hooks
│   ├── useAuth.ts
│   ├── useAppointments.ts
│   ├── useChats.ts
│   └── ...
│
├── types/                        # TypeScript interfaces
│   └── index.ts                 # All type definitions
│
├── constants/                    # App constants
│   └── index.ts                 # Colors, spacing, etc.
│
├── utils/                        # Utility functions
│   ├── helpers.ts               # String, date, format utils
│   └── validators.ts            # Form validators
│
├── assets/                       # Static assets
│   ├── fonts/                   # Custom fonts
│   ├── images/                  # App images
│   └── icons/                   # SVG icons
│
├── app.json                      # Expo config
├── app.tsx                       # App entry point
├── tsconfig.json                 # TypeScript config
├── package.json                  # Dependencies
├── BACKEND_ARCHITECTURE.md       # Architecture docs
├── SETUP_GUIDE.md               # Setup instructions
└── README.md                     # This file
```

### Data Flow

```
User Action (UI)
    ↓
Custom Hook (useAppointments)
    ↓
Service Layer (appointmentService)
    ↓
Firebase SDK
    ↓
Firestore Database
    ↓
Real-time Listener
    ↓
Zustand Store Update
    ↓
Component Re-render
```

---

## 🔧 Tech Stack

| Layer | Technology | Why? |
|-------|-----------|------|
| Mobile | React Native | Cross-platform iOS/Android |
| Navigation | Expo Router | File-based routing (Next.js-like) |
| State | Zustand | Lightweight, minimal boilerplate |
| Backend | Firebase | Real-time DB, Auth, Storage, Messaging |
| UI | NativeWind | Tailwind CSS for React Native |
| Forms | React Hook Form + Zod | Type-safe form validation |
| Async | React Query | Server state management |
| Animations | Reanimated | Native thread animations |
| Notifications | Expo + FCM | Push notifications |
| HTTP | Axios | Promise-based HTTP client |
| TypeScript | TypeScript 5 | Type safety |

---

## 📱 Key Screens

### Authentication Flow
```
Login Screen
    ↓
(No account?) → Sign Up Screen
     ↓
  Home Screen
```

### Home Screen
- Search doctors by specialization
- Categories carousel
- Upcoming appointments section
- Recommended doctors
- Nearby hospitals
- Quick actions

### Appointments Screen
- List of all appointments
- Filter by status
- Upcoming/Past sections
- Appointment details modal
- Cancel/Reschedule options

### Doctor Discovery
- Search and filter doctors
- Doctor cards with ratings
- Click to view full profile
- Book appointment button
- Reviews section

### Chat Screen
- List of all conversations
- Real-time message count
- Last message preview
- Click to open chat
- Typing indicators
- Message timestamps

### Profile Screen
- User information
- Edit profile
- Upload profile picture
- Medical history
- Saved doctors
- Settings
- Logout

---

## 🔐 Security Features

### Frontend Security
- ✅ Form input validation and sanitization
- ✅ Protected routes for authenticated users
- ✅ Secure token storage (Expo Secure Store)
- ✅ Password strength validation
- ✅ Error message sanitization

### Backend Security (Firestore Rules)
- ✅ Role-based access control
- ✅ User data isolation
- ✅ Doctor-patient relationships
- ✅ Data validation rules
- ✅ Rate limiting via Cloud Functions
- ✅ Read/Write permissions by role

### Data Protection
- ✅ HTTPS/TLS encryption in transit
- ✅ Firebase encryption at rest
- ✅ No plain-text passwords stored
- ✅ JWT token validation
- ✅ Secure API endpoints

---

## 🚀 Performance Optimizations

- **Lazy Loading**: Code splitting with React.lazy()
- **Pagination**: Load appointments/messages in batches
- **Caching**: React Query with configurable TTL
- **Memoization**: React.memo for expensive components
- **Image Optimization**: Compression and progressive loading
- **Skeleton Loaders**: Better perceived performance
- **Firestore Indexes**: Optimized queries
- **State Selectors**: Only re-render affected components

---

## 📚 Documentation

### Core Documentation
- **[BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md)** - Detailed backend logic explanation
- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Complete setup instructions
- **[SECURITY.md](./SECURITY.md)** - Security best practices
- **[API.md](./API.md)** - Service API reference

### Code Comments
Every service includes:
- 📝 Purpose explanation
- 🔄 Data flow diagrams
- 🛡️ Security considerations
- ⚡ Performance notes
- 🐛 Error handling

---

## 🎨 Design System

### Colors
- **Primary**: #2563EB (Blue)
- **Secondary**: #14B8A6 (Teal)
- **Accent**: #F59E0B (Amber)
- **Success**: #10B981 (Green)
- **Danger**: #EF4444 (Red)
- **Background**: #F8FAFC
- **Dark Background**: #0F172A

### Typography
- **Headings**: Poppins Bold/SemiBold
- **Body**: Inter Regular
- **Buttons**: Poppins Medium

### Spacing
- xs: 4px
- sm: 8px
- md: 12px
- lg: 16px
- xl: 24px

### Components
- Buttons (Primary, Secondary, Outline)
- Cards (Elevated, Flat)
- Input Fields (Text, Email, Phone, Password)
- Select/Dropdown
- Modals/Dialogs
- Toast/Snackbar
- Skeleton Loaders

---

## 🔄 Real-Time Features

### Appointment Booking
- Real-time slot availability
- Instant slot reservation
- Live appointment confirmations
- Status updates

### Chat System
- Real-time messages
- Typing indicators
- Read receipts
- Online/offline status

### Notifications
- Push notifications
- In-app alerts
- Notification center
- Message notifications

---

## 📊 Database Schema

### Collections
1. **users** - User profiles and auth
2. **doctors** - Doctor profiles and specialization
3. **hospitals** - Hospital information
4. **appointments** - Booking records
5. **chats** - Conversations with messages
6. **notifications** - Notification history
7. **reviews** - Doctor ratings and reviews
8. **payments** - Payment transactions

See [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md) for detailed schema.

---

## 🧪 Testing

### Unit Tests
```bash
npm run test
```

### Type Checking
```bash
npm run type-check
```

### Linting
```bash
npm run lint
```

---

## 📦 Installation

### Requirements
- Node.js 16+
- npm 8+ or yarn
- Expo CLI
- Firebase project

### Quick Start
```bash
# 1. Clone repository
git clone https://github.com/your-repo/hospital-scheduler.git
cd hospital-scheduler

# 2. Install dependencies
npm install

# 3. Configure Firebase
# Update app.json with Firebase credentials

# 4. Run development server
npm start

# 5. Open on device
# Scan QR code with Expo Go app
```

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed setup.

---

## 🚀 Deployment

### Production Build
```bash
# Build for iOS and Android
eas build --platform all

# Submit to app stores
eas submit --platform all
```

### Firebase Deployment
```bash
# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Cloud Functions
firebase deploy --only functions
```

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for deployment details.

---

## 🛠️ Development

### Create New Service
1. Add TypeScript types in `types/index.ts`
2. Create service file in `services/`
3. Implement backend logic with detailed comments
4. Export functions as default
5. Use in hooks

### Add New Screen
1. Create component in `components/screens/`
2. Add route in `app/` with Expo Router
3. Create corresponding hook in `hooks/`
4. Update navigation types
5. Add to routing config

### Modify UI Component
1. Edit in `components/common/`
2. Update props interface
3. Update all usages
4. Test on multiple screen sizes
5. Update documentation

---

## 📝 Code Style

### Naming Conventions
- **Components**: PascalCase (MyComponent.tsx)
- **Functions**: camelCase (myFunction)
- **Constants**: UPPER_SNAKE_CASE (MY_CONSTANT)
- **Interfaces**: PascalCase with "I" prefix (IUser)
- **Files**: kebab-case (my-component.tsx)

### Documentation
- 📝 JSDoc comments for functions
- 🔄 Data flow diagrams in complex logic
- 🛡️ Security notes for sensitive operations
- ⚡ Performance considerations

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

### Code Review Checklist
- [ ] TypeScript strict mode
- [ ] Components memoized where appropriate
- [ ] Security rules checked
- [ ] Performance optimized
- [ ] Documentation updated
- [ ] Tests pass

---

## 📄 License

This project is licensed under the MIT License - see [LICENSE](./LICENSE) file for details.

---

## 🙋 Support

### Documentation
- 📚 [Backend Architecture Guide](./BACKEND_ARCHITECTURE.md)
- 🔧 [Setup Guide](./SETUP_GUIDE.md)
- 🛡️ [Security Documentation](./SECURITY.md)

### Help
- 🐛 Report bugs in Issues
- 💡 Suggest features in Discussions
- 📧 Email: support@hospitalscheduler.com

---

## 🎯 Roadmap

### Phase 1 (Current)
- ✅ Authentication system
- ✅ Appointment booking
- ✅ Real-time chat
- ✅ Notifications

### Phase 2
- 📅 Video consultation integration
- 💳 Payment system
- 📊 Doctor analytics dashboard
- 📈 Admin panel

### Phase 3
- 🤖 AI-powered doctor recommendations
- 👥 Telemedicine features
- 🏥 Multi-hospital management
- 📱 Wearable integration

---

## 👨‍💻 About

Built with ❤️ for healthcare professionals and patients.

A production-ready example of:
- Modern React Native development
- Firebase real-time applications
- Scalable mobile architecture
- Enterprise-grade security

---

**Last Updated**: May 2024
**Version**: 1.0.0
**Status**: Production Ready ✅

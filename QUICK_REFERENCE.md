# QUICK REFERENCE GUIDE

## 🚀 Quick Start (5 minutes)

```bash
# 1. Install dependencies
npm install

# 2. Update Firebase credentials in app.json
# Copy your Firebase config from Firebase Console

# 3. Start development server
npm start

# 4. Open in browser or mobile
# Scan QR code with Expo Go app
```

---

## 📁 File Locations - Quick Find

### Core Services
| Feature | File | Lines | Status |
|---------|------|-------|--------|
| Authentication | `services/authService.ts` | 600+ | ✅ Complete |
| Appointments | `services/appointmentService.ts` | 800+ | ✅ Complete |
| Real-Time Chat | `services/chatService.ts` | 700+ | ✅ Complete |
| Notifications | `services/notificationService.ts` | 550+ | ✅ Complete |

### Key Components
| Component | File | Status |
|-----------|------|--------|
| Root App | `app.tsx` | ✅ Complete |
| Navigation | `app/_layout.tsx` | 🟡 Pending |
| Home Screen | `components/screens/app/HomeScreen.tsx` | ✅ Complete |
| Login Screen | `components/screens/auth/LoginScreen.tsx` | ✅ Complete |

### Configuration
| Config | File | Status |
|--------|------|--------|
| Firebase | `firebase/config.ts` | ✅ Complete |
| Security Rules | `firebase/firestore.rules` | ✅ Complete |
| State Store | `store/useAppStore.ts` | ✅ Complete |
| Types | `types/index.ts` | ✅ Complete |
| Constants | `constants/index.ts` | ✅ Complete |

---

## 🔧 Common Tasks

### Add New Feature

1. **Create Types** (if needed)
   ```typescript
   // types/index.ts
   export interface MyFeature {
     id: string;
     // ... properties
   }
   ```

2. **Create Service**
   ```typescript
   // services/myFeatureService.ts
   import { firestore } from '@firebase/config';
   
   export async function myFeatureFunction() {
     // Implementation
   }
   ```

3. **Create Hook**
   ```typescript
   // hooks/useAppHooks.ts (add to file)
   export function useMyFeature() {
     // Hook logic
   }
   ```

4. **Use in Component**
   ```typescript
   // components/screens/MyScreen.tsx
   const { data } = useMyFeature();
   ```

### Add New Screen

1. **Create Component**
   ```typescript
   // components/screens/app/MyScreen.tsx
   export default function MyScreen() {
     return <View>{/* UI */}</View>;
   }
   ```

2. **Add Route**
   ```typescript
   // app/my-screen.tsx (or in (app) group)
   import MyScreen from '@components/screens/app/MyScreen';
   export default MyScreen;
   ```

3. **Add Navigation**
   ```typescript
   // In any component
   navigation.navigate('MyScreen');
   ```

### Update Styles

All styling uses constants from `constants/index.ts`:

```typescript
import { COLORS, SPACING, TYPOGRAPHY } from '@constants/index';

// Usage
<View style={{ backgroundColor: COLORS.primary, padding: SPACING.lg }}>
  <Text style={{ fontSize: TYPOGRAPHY.h5, fontFamily: TYPOGRAPHY.heading }}>
    Title
  </Text>
</View>
```

### Handle Errors

Use consistent error handling pattern:

```typescript
try {
  // Operation
} catch (error: any) {
  console.error('Feature Error:', error);
  // Show user-friendly message
}
```

---

## 🎨 Design System Reference

### Colors
```typescript
COLORS.primary     // #2563EB (Blue)
COLORS.secondary   // #14B8A6 (Teal)
COLORS.accent      // #F59E0B (Amber)
COLORS.success     // #10B981 (Green)
COLORS.danger      // #EF4444 (Red)
COLORS.white       // #FFFFFF
COLORS.black       // #000000
```

### Spacing
```typescript
SPACING.xs    // 4px
SPACING.sm    // 8px
SPACING.md    // 12px
SPACING.lg    // 16px
SPACING.xl    // 24px
SPACING.xxl   // 32px
SPACING.xxxl  // 48px
```

### Typography
```typescript
TYPOGRAPHY.h1              // 32px, bold
TYPOGRAPHY.h2              // 28px, bold
TYPOGRAPHY.h3              // 24px, semibold
TYPOGRAPHY.h4              // 20px, semibold
TYPOGRAPHY.h5              // 18px, semibold
TYPOGRAPHY.body            // 16px, regular
TYPOGRAPHY.bodySmall       // 14px, regular
TYPOGRAPHY.caption         // 12px, regular
TYPOGRAPHY.heading         // Poppins Bold
TYPOGRAPHY.headingSemibold // Poppins SemiBold
TYPOGRAPHY.button          // Poppins Medium
```

### Shadows
```typescript
SHADOWS.none  // No shadow
SHADOWS.sm    // Small elevation
SHADOWS.md    // Medium elevation
SHADOWS.lg    // Large elevation
SHADOWS.xl    // Extra large elevation
```

---

## 📊 Data Flow

### Typical Feature Implementation

```
UI Component
    ↓
Custom Hook (useFeature)
    ↓
Service Layer (featureService)
    ↓
Firebase SDK
    ↓
Firestore Database
    ↓
Real-time Listener (onSnapshot)
    ↓
Zustand Store Update
    ↓
Component Re-render
```

### Example: Load Appointments

```typescript
// 1. Component
function AppointmentsScreen() {
  const { appointments, loading } = useAppointmentsHook(userId, userRole);
  return <FlatList data={appointments} />;
}

// 2. Hook
export function useAppointmentsHook(userId, userRole) {
  const [appointments, setAppointments] = useAppStore(...);
  useEffect(() => {
    const unsubscribe = setupAppointmentListener(userId, (data) => {
      setAppointments(data);
    });
    return unsubscribe; // Cleanup
  }, [userId]);
}

// 3. Service
export function setupAppointmentListener(userId, callback) {
  const q = query(
    collection(firestore, 'appointments'),
    where('userId', '==', userId)
  );
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => doc.data());
    callback(data);
  });
}

// 4. Firestore
// Real-time WebSocket listener triggered
// Data syncs instantly
```

---

## 🐛 Debugging Tips

### Check Real-Time Listeners
```typescript
// In app.tsx or hook
useEffect(() => {
  console.log('Setting up listener for:', userId);
  const unsubscribe = setupListener(...);
  return () => {
    console.log('Cleaning up listener');
    unsubscribe();
  };
}, [userId]);
```

### Verify Store State
```typescript
// In any component
const store = useAppStore.getState();
console.log('Current store state:', store);
```

### Check Redux DevTools
1. Open Redux DevTools browser extension
2. Connected if using `devtools` middleware
3. Can replay actions and see state changes

### Monitor Network
1. Open Chrome DevTools (browser)
2. Check Network tab for API calls
3. Check Console for Firebase errors

### Test Offline
1. Open DevTools Network tab
2. Select "Offline" mode
3. Verify offline caching works
4. Go online to see sync

---

## 🔒 Security Checklist

When adding new features:

- [ ] Firestore rules updated for new collections
- [ ] Input validation added (frontend)
- [ ] Error messages don't expose sensitive info
- [ ] Tokens stored in Secure Store (not AsyncStorage)
- [ ] User data isolated (can't access others' data)
- [ ] Admin-only operations have role check
- [ ] Rate limiting considered
- [ ] Sensitive data encrypted

---

## 📈 Performance Tips

### Optimize Components
```typescript
// Use React.memo for expensive components
export const ExpensiveComponent = React.memo(function MyComponent(props) {
  return <View>{/* Component */}</View>;
});
```

### Use Selectors
```typescript
// DON'T: Re-renders on ANY store change
const store = useAppStore();

// DO: Only re-render on relevant changes
const appointments = useAppStore(state => state.appointments);
```

### Pagination
```typescript
// Load in batches
const getAppointments = async (page = 1) => {
  const pageSize = 10;
  const skip = (page - 1) * pageSize;
  // Query with pagination
};
```

### Memoization
```typescript
// Expensive computation
const memoized = useMemo(() => {
  return expensiveComputation(data);
}, [data]);
```

---

## 🧪 Testing Commands

```bash
# Type check
npm run type-check

# Lint code
npm run lint

# Build for production
npm run build:web

# Test on device
npm start
# Scan QR code with Expo Go
```

---

## 📱 Device Testing

### Android
```bash
# Option 1: Emulator
npm start
# Select "a"

# Option 2: Physical device
npm start
# Scan QR with Expo Go app

# Option 3: APK
eas build --platform android
```

### iOS
```bash
# Option 1: Simulator
npm start
# Select "i"

# Option 2: Physical device
npm start
# Scan QR with Expo Go app

# Option 3: IPA
eas build --platform ios
```

---

## 🔑 Environment Variables

Create `.env` file in root:
```
FIREBASE_API_KEY=your_key_here
FIREBASE_AUTH_DOMAIN=your_domain_here
FIREBASE_PROJECT_ID=your_project_here
FIREBASE_STORAGE_BUCKET=your_bucket_here
FIREBASE_MESSAGING_SENDER_ID=your_sender_id_here
FIREBASE_APP_ID=your_app_id_here
```

Load in code:
```typescript
import * as Constants from 'expo-constants';
const firebaseConfig = Constants.expoConfig?.extra?.firebase;
```

---

## 🚨 Common Errors & Solutions

### "Module not found"
```
Solution: Run npm install again
npm install
```

### "Port 8081 already in use"
```
Solution: Kill process or use different port
npm start -- --port 8082
```

### "Firebase config not loaded"
```
Solution: Check app.json has Firebase credentials
Look at SETUP_GUIDE.md step 4
```

### "Notifications not working"
```
Solution: Check permissions and token
1. Run initializeNotificationsService()
2. Verify FCM token in Firestore
3. Check Cloud Function deployment
```

### "Real-time listeners not updating"
```
Solution: Check Firestore rules and unsubscribe cleanup
1. Verify Firestore rules allow read
2. Check listener cleanup in useEffect
3. Verify onSnapshot callback fires
```

---

## 📚 Key Files to Study

1. **Backend Logic**: `services/appointmentService.ts` (transactions)
2. **Real-Time**: `services/chatService.ts` (WebSocket listeners)
3. **State**: `store/useAppStore.ts` (Zustand patterns)
4. **Types**: `types/index.ts` (Type system)
5. **Security**: `firebase/firestore.rules` (RBAC)

---

## 🎯 Checklist for New Developer

- [ ] Cloned repository
- [ ] Read README.md
- [ ] Installed Node.js and Expo CLI
- [ ] Created Firebase project
- [ ] Updated app.json with credentials
- [ ] Ran npm install
- [ ] Started with npm start
- [ ] Tested on device
- [ ] Read BACKEND_ARCHITECTURE.md
- [ ] Studied services/appointmentService.ts
- [ ] Ran through codebase once

---

## 💡 Pro Tips

1. **Use selectors**: `useAppStore(state => state.appointments)` over `useAppStore()`
2. **Extract constants**: Put magic numbers in `constants/index.ts`
3. **Use types**: Import from `types/index.ts` for all data
4. **Comment complex logic**: Especially with Firestore transactions
5. **Test on device**: Web doesn't always match mobile
6. **Use real-time listeners**: Don't poll for updates
7. **Handle offline**: Design with offline-first mindset
8. **Optimize renders**: Use React.memo and selectors

---

## 🆘 Need Help?

- **Setup Issues**: See SETUP_GUIDE.md
- **Architecture Questions**: See BACKEND_ARCHITECTURE.md
- **Type Questions**: See types/index.ts
- **Code Examples**: See existing services
- **Design Questions**: See constants/index.ts

---

## 📞 Support

For issues or questions:
1. Check the relevant documentation file
2. Look at similar working code
3. Check Firebase documentation
4. Review inline code comments
5. Enable debug logging

Happy coding! 🚀

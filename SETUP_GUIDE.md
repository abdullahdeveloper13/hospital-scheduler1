# Hospital Appointment Scheduler - Complete Setup Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Firebase Setup](#firebase-setup)
3. [Local Environment Setup](#local-environment-setup)
4. [Project Configuration](#project-configuration)
5. [Running the App](#running-the-app)
6. [Deployment](#deployment)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements
- **Node.js**: 16.x or higher
- **npm**: 8.x or higher
- **Git**: Latest version
- **Expo CLI**: Latest version

### Operating System
- **macOS/Linux**: Full support
- **Windows**: Requires WSL2 for optimal development

### Mobile Devices
- **iOS**: iPhone 11+ (iOS 13+)
- **Android**: Any device (Android 10+)

### Development Tools
- **IDE**: VS Code recommended
- **Expo Go App**: Download on phone for testing
- **Android Emulator** (optional): for Android testing
- **iOS Simulator** (optional): for iOS testing (macOS only)

---

## Firebase Setup

### Step 1: Create Firebase Project

```bash
# 1. Visit https://console.firebase.google.com
# 2. Click "Create project"
# 3. Enter project name: "HospitalScheduler"
# 4. Follow prompts to create project

# Expected result:
# Project created at console.firebase.google.com/project/hospital-scheduler
```

### Step 2: Enable Authentication Methods

```bash
# In Firebase Console:
1. Navigate to: Build > Authentication > Sign-in method
2. Enable: Email/Password
   - Allow password-less sign in: Disabled
   - Email link: Optional
3. Enable: Google Sign-In (optional)
4. Enable: Apple Sign-In (optional for iOS)
```

### Step 3: Create Firestore Database

```bash
# In Firebase Console:
1. Navigate to: Build > Firestore Database
2. Click: "Create database"
3. Security rules: Choose "Start in test mode"
   - ⚠️ IMPORTANT: Test mode allows all reads/writes
   - Replace with production rules from firebase/firestore.rules
4. Location: Select closest to your users
5. Click: "Create"

# After creation, update security rules:
# 1. Go to: Rules tab
# 2. Replace content with firebase/firestore.rules
# 3. Click: Publish
```

### Step 4: Enable Storage

```bash
# In Firebase Console:
1. Navigate to: Build > Storage
2. Click: "Get started"
3. Security rules: Start with test rules
4. Default location: Select appropriate region
5. Click: Done

# Update storage rules (optional):
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow authenticated users to upload/download
    match /users/{userId}/{allPaths=**} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

### Step 5: Enable Cloud Messaging

```bash
# In Firebase Console:
1. Navigate to: Engage > Messaging
2. Click: "Create your first campaign"
3. Or go to: Project Settings > Cloud Messaging
4. Copy: "Sender ID" and "Server Key"
   - Server Key needed for backend notifications
   - Sender ID used in app configuration
```

### Step 6: Get Firebase Configuration

```bash
# In Firebase Console:
1. Click: Project Settings (gear icon)
2. Click: "Your apps" section
3. Click: "</> Web"
   - If not created, click "Add app"
4. Copy the config object:

{
  "apiKey": "YOUR_API_KEY",
  "authDomain": "YOUR_PROJECT.firebaseapp.com",
  "projectId": "YOUR_PROJECT_ID",
  "storageBucket": "YOUR_PROJECT.appspot.com",
  "messagingSenderId": "YOUR_MESSAGING_SENDER_ID",
  "appId": "YOUR_APP_ID"
}
```

---

## Local Environment Setup

### Step 1: Install Node.js

```bash
# macOS (using Homebrew)
brew install node

# Windows (using Chocolatey)
choco install nodejs

# Linux (using apt)
sudo apt-get install nodejs npm

# Verify installation
node --version  # Should be 16+
npm --version   # Should be 8+
```

### Step 2: Install Expo CLI

```bash
npm install -g expo-cli

# Verify installation
expo --version

# Optional: Login to Expo
expo login
```

### Step 3: Clone Repository

```bash
git clone https://github.com/your-username/hospital-scheduler.git
cd hospital-scheduler
```

### Step 4: Install Dependencies

```bash
# Install all npm packages
npm install

# This installs:
# - React Native & Expo packages
# - Firebase SDK
# - State management (Zustand)
# - Form validation (React Hook Form)
# - Other dependencies from package.json
```

### Step 5: Install Development Tools

```bash
# Optional: Android development tools
# Download Android Studio and SDK tools

# Optional: Xcode for iOS
# Download Xcode from App Store (macOS only)

# Install Expo Go on phone
# iOS: Download from App Store
# Android: Download from Google Play
```

---

## Project Configuration

### Step 1: Firebase Credentials

```bash
# Update app.json with Firebase credentials

Open: app.json

Modify the "extra" section:
{
  "expo": {
    "extra": {
      "firebaseApiKey": "YOUR_API_KEY",
      "firebaseAuthDomain": "YOUR_PROJECT.firebaseapp.com",
      "firebaseProjectId": "YOUR_PROJECT_ID",
      "firebaseStorageBucket": "YOUR_PROJECT.appspot.com",
      "firebaseMessagingSenderId": "YOUR_MESSAGING_SENDER_ID",
      "firebaseAppId": "YOUR_APP_ID"
    }
  }
}
```

### Step 2: Environment Variables

```bash
# Create .env file in root directory
touch .env

# Add configuration:
EXPO_PUBLIC_FIREBASE_API_KEY=YOUR_API_KEY
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_PROJECT.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_PROJECT.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID
EXPO_PUBLIC_FIREBASE_APP_ID=YOUR_APP_ID
```

### Step 3: Custom Font Setup

```bash
# Create assets/fonts directory
mkdir -p assets/fonts

# Copy font files (TTF format):
- Poppins-Bold.ttf
- Poppins-SemiBold.ttf
- Poppins-Medium.ttf
- Inter-Regular.ttf

# Fonts are loaded in app.tsx
```

### Step 4: NativeWind Configuration

```bash
# NativeWind is configured in:
# 1. package.json - expo.plugins includes nativewind/tailwind
# 2. tailwind.config.js - Tailwind configuration
# 3. global.css - Global styles

# No additional setup needed if following template
```

### Step 5: Firebase Cloud Functions (Optional)

```bash
# For production, deploy Cloud Functions for:
# 1. Sending appointment reminders
# 2. Updating doctor ratings
# 3. Sending payment confirmations
# 4. Complex business logic

# Install Firebase CLI
npm install -g firebase-tools

# Initialize functions
firebase init functions

# Deploy functions
firebase deploy --only functions
```

---

## Running the App

### Web Browser

```bash
npm run web

# App opens at: http://localhost:19006
# Hot reload enabled - changes instant

# Features working:
# ✓ Authentication
# ✓ Firestore queries
# ✓ Chat messages
# ✓ Notifications (limited)
```

### Android Phone

```bash
# Option 1: Using Expo Go (Easiest)
npm start
# Scan QR code with Expo Go app
# App loads on phone instantly

# Option 2: Build APK (Standalone)
expo build:android

# Option 3: Using Android Emulator
npm run android

# Features working:
# ✓ All authentication
# ✓ Real-time messages
# ✓ Push notifications
# ✓ Camera/gallery access
```

### iOS Phone

```bash
# Option 1: Using Expo Go (Easiest)
npm start
# Scan QR code with Expo Go app

# Option 2: Build IPA (Standalone, macOS only)
expo build:ios

# Option 3: Using iOS Simulator (macOS only)
npm run ios

# Features working:
# ✓ All authentication
# ✓ Real-time messages
# ✓ Push notifications (requires APNs setup)
# ✓ Camera/gallery access
```

### Development Commands

```bash
# Start development server
npm start

# Start with Android emulator
npm run android

# Start with iOS simulator
npm run ios

# Start web version
npm run web

# Run TypeScript type checking
npm run type-check

# Run linter
npm run lint

# Run tests
npm run test
```

---

## Dummy Data Setup

### Create Initial Doctor Data

```bash
# Option 1: Firebase Console (Manual)
1. Go to Firestore Database
2. Create collection: "doctors"
3. Add document with sample data:
   {
     "id": "doctor_1",
     "name": "Dr. John Smith",
     "email": "john@example.com",
     "specialization": "Cardiologist",
     "experience": 10,
     "consultationFee": 50,
     "rating": 4.8,
     "totalReviews": 156,
     "hospitalId": "hospital_1"
   }

# Option 2: Cloud Function (Automated)
# Deploy seed function that creates dummy data
firebase deploy --only functions
```

### Create Hospitals

```bash
# Similar process:
# Create collection: "hospitals"
# Add sample hospital documents
```

### Initialize Test Users

```bash
# Create test accounts in Firebase Auth Console:
# 1. Patient account:
#    email: patient@test.com
#    password: Test@123456

# 2. Doctor account:
#    email: doctor@test.com
#    password: Test@123456

# 3. Admin account:
#    email: admin@test.com
#    password: Test@123456
```

---

## Deployment

### Deploy to Expo EAS (Recommended)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Build and submit to app stores
eas build --platform all
eas submit --platform all

# This handles:
# ✓ Building production APK/IPA
# ✓ Code signing
# ✓ Uploading to app stores
```

### Deploy to Google Play Store

```bash
# Requirements:
# - Google Play Developer account ($25 one-time)
# - Signed Android keystore
# - App screenshots and description

# Build signed APK
eas build --platform android --release

# Upload to Play Store via:
# 1. Play Store Console
# 2. Or automated via eas submit
```

### Deploy to Apple App Store

```bash
# Requirements:
# - Apple Developer account ($99/year)
# - App Review approval

# Build signed IPA
eas build --platform ios

# Upload to App Store via:
# 1. App Store Connect
# 2. Or automated via eas submit
```

### Deploy Firestore Rules

```bash
# Update production rules
firebase deploy --only firestore:rules

# Update storage rules
firebase deploy --only storage

# Deploy everything
firebase deploy
```

---

## Troubleshooting

### Common Issues

#### 1. "Cannot find module 'firebase'"

```bash
Solution:
npm install firebase
npm install expo

# If still failing:
rm -rf node_modules package-lock.json
npm install
```

#### 2. "Port 8081 is already in use"

```bash
Solution:
# Kill process on port 8081
lsof -ti:8081 | xargs kill -9

# Or use different port
expo start --port 3000
```

#### 3. "Firebase config is not loaded"

```bash
Ensure:
1. app.json has correct Firebase credentials
2. firebase/config.ts is importing from app.json
3. No typos in credentials

Debug:
console.log(Constants.expoConfig?.extra?.firebaseProjectId)
```

#### 4. "Notifications not working"

```bash
Check:
1. Permissions granted in iOS/Android settings
2. Firebase project has Cloud Messaging enabled
3. Device token saved in Firestore user document
4. App has foreground notification handler setup

Test:
Send test message from Firebase Console:
Build > Cloud Messaging > Send test message
```

#### 5. "Firestore security rules error"

```bash
Common cause: Rules syntax error

Fix:
1. Check firebase/firestore.rules for syntax errors
2. Verify function names and syntax
3. Test in Firebase Console
4. Check server logs for specific errors
```

#### 6. "Real-time listeners not updating"

```bash
Check:
1. Listener properly unsubscribed on unmount
2. Data actually changed in Firestore
3. Security rules allow read access
4. Connection is stable

Debug:
console.log('Listener fired with:', data)
```

#### 7. "App freezes on startup"

```bash
Common causes:
- Large Firestore query
- Multiple simultaneous listeners
- Memory leak

Fix:
1. Add pagination to queries
2. Lazy load non-critical data
3. Profile with React Native Debugger
```

### Debug Mode

```bash
# Enable debug logging
Set __DEV__ = true

# Use React Native Debugger
npm install -g react-native-debugger

# Connect device:
1. Open React Native Debugger
2. Run: expo start --dev-client
3. Shake phone: Enable debug
4. Select: "Connect to debugger"
```

### Performance Profiling

```bash
# Profile app performance
expo start

# In app:
1. Shake phone
2. Select: "Profiler"
3. Record performance
4. Analyze frame drops

# Check console:
- Slow queries
- Memory usage
- Network requests
```

---

## Next Steps

1. **Customize UI**: Modify colors, fonts in constants/
2. **Add Business Logic**: Implement backend Cloud Functions
3. **Setup Payments**: Integrate Stripe/Razorpay
4. **Configure Email**: Setup SendGrid for notifications
5. **Analytics**: Add Firebase Analytics events
6. **Testing**: Write Jest tests for services
7. **Deployment**: Deploy to app stores

---

## Support

For issues:
1. Check Troubleshooting section
2. Review Firebase documentation
3. Check React Native docs
4. Search GitHub issues
5. Contact support team

---

## License

MIT License - See LICENSE file for details

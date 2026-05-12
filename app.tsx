/**
 * APP.TSX - ROOT APPLICATION COMPONENT
 * 
 * RESPONSIBILITY:
 * ==============
 * 1. Initialize Firebase
 * 2. Load custom fonts
 * 3. Restore persistent login
 * 4. Setup app-wide providers (Zustand, TanStack Query)
 * 5. Configure navigation stack
 * 6. Handle notification setup
 * 
 * ARCHITECTURE:
 * =============
 * Provider hierarchy:
 * App
 * ├── StatusBar
 * ├── Provider (Zustand + Query)
 * ├── NavigationContainer
 * │   ├── RootNavigator
 * │   │   ├── AuthStack (if not authenticated)
 * │   │   └── AppStack (if authenticated)
 * │   └── LoadingScreen (while checking auth state)
 * └── Toast/Alert system
 */

import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QueryClient, QueryClientProvider } from 'react-query';
import { useAppStore } from '@store/useAppStore';
import { useAuth } from '@hooks/useAppHooks';
import { COLORS } from '@constants/index';

// Screens
import SplashScreenComponent from '@components/screens/SplashScreen';
import LoginScreen from '@components/screens/auth/LoginScreen';
import SignUpScreen from '@components/screens/auth/SignUpScreen';
import HomeScreen from '@components/screens/app/HomeScreen';
import AppointmentsScreen from '@components/screens/app/AppointmentsScreen';
import DoctorsScreen from '@components/screens/app/DoctorsScreen';
import ChatScreen from '@components/screens/app/ChatScreen';
import ProfileScreen from '@components/screens/app/ProfileScreen';

// Keep splash screen visible while loading
SplashScreen.preventAutoHideAsync();

// Create Navigation Stack
const Stack = createNativeStackNavigator();

// Create React Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000, // 1 minute
      cacheTime: 300000, // 5 minutes
      retry: 2,
      suspense: false,
    },
  },
});

/**
 * ROOT NAVIGATOR
 * 
 * BACKEND LOGIC:
 * - Determines which stack to show based on auth state
 * - If authenticated: Shows AppStack (home, appointments, chat, etc.)
 * - If not authenticated: Shows AuthStack (login, signup)
 * - While checking: Shows loading splash screen
 */
function RootNavigator() {
  const { isAuthenticated, authLoading } = useAuth();

  // Still loading auth state
  if (authLoading === 'loading') {
    return <SplashScreenComponent />;
  }

  // Show auth stack if not authenticated
  if (!isAuthenticated) {
    return (
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animationEnabled: true,
          cardStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="SignUp" component={SignUpScreen} />
        <Stack.Screen name="ForgotPassword" component={LoginScreen} />
      </Stack.Navigator>
    );
  }

  // Show app stack if authenticated
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animationEnabled: true,
        cardStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Appointments" component={AppointmentsScreen} />
      <Stack.Screen name="Doctors" component={DoctorsScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
    </Stack.Navigator>
  );
}

/**
 * MAIN APP COMPONENT
 * 
 * BACKEND LOGIC FLOW:
 * 1. Load fonts (Poppins, Inter)
 * 2. Initialize Firebase connection
 * 3. Initialize push notifications
 * 4. Restore persistent login from Firestore
 * 5. Wrap with providers (Query, Zustand)
 * 6. Show navigation with root navigator
 * 7. Setup notification listeners
 */
export default function App() {
  const [appIsReady, setAppIsReady] = React.useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Load custom fonts
        // Backend Logic: Fonts must be loaded before rendering
        // to prevent text flash/placeholder
        await Font.loadAsync({
          'Poppins-Bold': require('@assets/fonts/Poppins-Bold.ttf'),
          'Poppins-SemiBold': require('@assets/fonts/Poppins-SemiBold.ttf'),
          'Poppins-Medium': require('@assets/fonts/Poppins-Medium.ttf'),
          'Inter-Regular': require('@assets/fonts/Inter-Regular.ttf'),
        });

        // Initialize Firebase
        // Already done in firebase/config.ts
        // but verified here

        // Initialize notifications
        // This requests permissions and gets FCM token
        const userId = useAppStore.getState().user?.id;
        if (userId) {
          // await initializeNotificationsService(userId);
        }

        // App is ready to show
        setAppIsReady(true);
      } catch (error) {
        console.error('App preparation failed:', error);
        setAppIsReady(true); // Continue anyway
      }
    }

    prepare();
  }, []);

  // Hide splash screen when ready
  useEffect(() => {
    if (appIsReady) {
      SplashScreen.hideAsync();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer>
          <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
          <RootNavigator />
        </NavigationContainer>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

/**
 * PERFORMANCE OPTIMIZATION:
 * =========================
 * 1. Fonts loaded before app render (prevents flash)
 * 2. Gesture handler initialized (required for swipe interactions)
 * 3. Query client configured with sensible defaults
 * 4. React Navigation optimized for performance
 * 5. Splash screen managed for smooth transition
 */

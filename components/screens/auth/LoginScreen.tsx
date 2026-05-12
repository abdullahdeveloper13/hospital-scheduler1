/**
 * LOGIN SCREEN - AUTHENTICATION ENTRY POINT
 * 
 * BACKEND LOGIC:
 * 1. User enters email and password
 * 2. Validate input (format, length)
 * 3. Call authService.loginService()
 * 4. Firebase Auth verifies credentials
 * 5. Fetch user profile from Firestore
 * 6. Store token in Secure Store
 * 7. Update global state
 * 8. Navigate to Home Screen
 */

import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useAppStore } from '@store/useAppStore';
import { useLogin } from '@hooks/useAppHooks';
import { COLORS, SPACING, TYPOGRAPHY } from '@constants/index';
import { validateEmail, validatePassword } from '@utils/helpers';

interface LoginFormData {
  email: string;
  password: string;
}

/**
 * LOGIN SCREEN COMPONENT
 * 
 * FEATURES:
 * - Email/password form
 * - Input validation
 * - Loading state with spinner
 * - Error message display
 * - Forgot password link
 * - Sign up navigation
 */
export default function LoginScreen({ navigation }: any) {
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState<Partial<LoginFormData>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { authLoading } = useAppStore();
  const { login } = useLogin();

  /**
   * VALIDATE FORM
   * 
   * VALIDATION LOGIC:
   * - Email format check (regex)
   * - Email length check (max 255 chars)
   * - Password length check (min 6 chars)
   * - No special characters in email
   * 
   * WHY FRONTEND VALIDATION:
   * - Instant feedback to user
   * - Better UX (no waiting for server)
   * - Reduce API calls
   * - Firestore rules provide backend validation
   */
  const validateForm = (): boolean => {
    const newErrors: Partial<LoginFormData> = {};

    // Validate email
    const emailValidation = validateEmail(formData.email);
    if (!emailValidation.valid) {
      newErrors.email = emailValidation.error;
    }

    // Validate password
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * HANDLE LOGIN
   * 
   * BACKEND LOGIC:
   * 1. Validate form inputs
   * 2. Send to Firebase Auth
   * 3. Firebase verifies password against hash
   * 4. Generate JWT token
   * 5. Fetch user profile from Firestore
   * 6. Store token in secure storage
   * 7. Update app state
   * 8. Navigate to home
   * 
   * ERROR HANDLING:
   * - auth/user-not-found: Email not registered
   * - auth/wrong-password: Incorrect password
   * - auth/too-many-requests: Account temporarily locked
   * - Network error: Show retry option
   */
  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setApiError(null);

    try {
      await login(formData.email, formData.password);
      // Navigation happens automatically via useAuth in app.tsx
    } catch (error: any) {
      const errorMessage = error.message || 'Login failed. Please try again.';
      setApiError(errorMessage);
      Alert.alert('Login Failed', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: COLORS.background }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: SPACING.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={{ marginBottom: SPACING.xxxl, alignItems: 'center' }}>
          <Text
            style={{
              fontSize: 48,
              marginBottom: SPACING.md,
            }}
          >
            ⚕️
          </Text>
          <Text
            style={{
              fontSize: TYPOGRAPHY.h2,
              fontFamily: TYPOGRAPHY.heading,
              color: COLORS.black,
              marginBottom: SPACING.sm,
            }}
          >
            Hospital Scheduler
          </Text>
          <Text
            style={{
              fontSize: TYPOGRAPHY.body,
              fontFamily: TYPOGRAPHY.body,
              color: COLORS.gray600,
              textAlign: 'center',
            }}
          >
            Connect with doctors and book appointments
          </Text>
        </View>

        {/* ERROR MESSAGE */}
        {apiError && (
          <View
            style={{
              backgroundColor: COLORS.danger + '20',
              borderRadius: 8,
              padding: SPACING.md,
              marginBottom: SPACING.lg,
              borderLeftWidth: 4,
              borderLeftColor: COLORS.danger,
            }}
          >
            <Text
              style={{
                fontSize: TYPOGRAPHY.bodySmall,
                fontFamily: TYPOGRAPHY.body,
                color: COLORS.danger,
              }}
            >
              {apiError}
            </Text>
          </View>
        )}

        {/* EMAIL INPUT */}
        <View style={{ marginBottom: SPACING.lg }}>
          <Text
            style={{
              fontSize: TYPOGRAPHY.bodySmall,
              fontFamily: TYPOGRAPHY.button,
              color: COLORS.black,
              marginBottom: SPACING.sm,
            }}
          >
            Email Address
          </Text>
          <View
            style={{
              borderWidth: 1,
              borderColor: errors.email ? COLORS.danger : COLORS.gray300,
              borderRadius: 8,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.md,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Text style={{ marginRight: SPACING.sm }}>📧</Text>
            <TextInput
              placeholder=\"Enter your email\"
              placeholderTextColor={COLORS.gray400}
              value={formData.email}
              onChangeText={(text) => {
                setFormData({ ...formData, email: text });
                // Clear error when user starts typing
                if (errors.email) {
                  setErrors({ ...errors, email: undefined });
                }
              }}
              keyboardType=\"email-address\"
              editable={!isLoading}
              style={{
                flex: 1,
                fontFamily: TYPOGRAPHY.body,
                color: COLORS.black,
                fontSize: TYPOGRAPHY.body,
              }}
            />
          </View>
          {errors.email && (
            <Text
              style={{
                fontSize: TYPOGRAPHY.caption,
                fontFamily: TYPOGRAPHY.body,
                color: COLORS.danger,
                marginTop: SPACING.xs,
              }}
            >
              {errors.email}
            </Text>
          )}
        </View>

        {/* PASSWORD INPUT */}
        <View style={{ marginBottom: SPACING.lg }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: SPACING.sm,
            }}
          >
            <Text
              style={{
                fontSize: TYPOGRAPHY.bodySmall,
                fontFamily: TYPOGRAPHY.button,
                color: COLORS.black,
              }}
            >
              Password
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text
                style={{
                  fontSize: TYPOGRAPHY.bodySmall,
                  fontFamily: TYPOGRAPHY.button,
                  color: COLORS.primary,
                }}
              >
                Forgot?
              </Text>
            </TouchableOpacity>
          </View>
          <View
            style={{
              borderWidth: 1,
              borderColor: errors.password ? COLORS.danger : COLORS.gray300,
              borderRadius: 8,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.md,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Text style={{ marginRight: SPACING.sm }}>🔒</Text>
            <TextInput
              placeholder=\"Enter your password\"
              placeholderTextColor={COLORS.gray400}
              value={formData.password}
              onChangeText={(text) => {
                setFormData({ ...formData, password: text });
                if (errors.password) {
                  setErrors({ ...errors, password: undefined });
                }
              }}
              secureTextEntry
              editable={!isLoading}
              style={{
                flex: 1,
                fontFamily: TYPOGRAPHY.body,
                color: COLORS.black,
                fontSize: TYPOGRAPHY.body,
              }}
            />
          </View>
          {errors.password && (
            <Text
              style={{
                fontSize: TYPOGRAPHY.caption,
                fontFamily: TYPOGRAPHY.body,
                color: COLORS.danger,
                marginTop: SPACING.xs,
              }}
            >
              {errors.password}
            </Text>
          )}
        </View>

        {/* LOGIN BUTTON */}
        <TouchableOpacity
          onPress={handleLogin}
          disabled={isLoading}
          style={{
            backgroundColor: isLoading ? COLORS.gray400 : COLORS.primary,
            paddingVertical: SPACING.md,
            borderRadius: 8,
            alignItems: 'center',
            marginBottom: SPACING.lg,
            opacity: isLoading ? 0.7 : 1,
          }}
        >
          {isLoading ? (
            <ActivityIndicator color={COLORS.white} size=\"small\" />
          ) : (
            <Text
              style={{
                fontSize: TYPOGRAPHY.body,
                fontFamily: TYPOGRAPHY.button,
                color: COLORS.white,
              }}
            >
              Login
            </Text>
          )}
        </TouchableOpacity>

        {/* SIGN UP LINK */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: TYPOGRAPHY.body,
              fontFamily: TYPOGRAPHY.body,
              color: COLORS.gray600,
              marginRight: SPACING.sm,
            }}
          >
            Don't have an account?
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('SignUp')}
            disabled={isLoading}
          >
            <Text
              style={{
                fontSize: TYPOGRAPHY.body,
                fontFamily: TYPOGRAPHY.button,
                color: COLORS.primary,
              }}
            >
              Sign Up
            </Text>
          </TouchableOpacity>
        </View>

        {/* DEMO CREDENTIALS (for testing) */}
        <View
          style={{
            marginTop: SPACING.xxxl,
            paddingTop: SPACING.lg,
            borderTopWidth: 1,
            borderTopColor: COLORS.gray200,
          }}
        >
          <Text
            style={{
              fontSize: TYPOGRAPHY.caption,
              fontFamily: TYPOGRAPHY.body,
              color: COLORS.gray500,
              marginBottom: SPACING.sm,
            }}
          >
            Demo Credentials (Testing):
          </Text>
          <TouchableOpacity
            onPress={() => {
              setFormData({
                email: 'patient@test.com',
                password: 'Test@123456',
              });
            }}
            style={{ paddingVertical: SPACING.sm }}
          >
            <Text
              style={{
                fontSize: TYPOGRAPHY.bodySmall,
                fontFamily: TYPOGRAPHY.body,
                color: COLORS.primary,
              }}
            >
              👤 Login as Patient
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setFormData({
                email: 'doctor@test.com',
                password: 'Test@123456',
              });
            }}
            style={{ paddingVertical: SPACING.sm }}
          >
            <Text
              style={{
                fontSize: TYPOGRAPHY.bodySmall,
                fontFamily: TYPOGRAPHY.body,
                color: COLORS.primary,
              }}
            >
              👨‍⚕️ Login as Doctor
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Component export
export { LoginScreen as default };

/**
 * PLACEHOLDER SCREENS
 * Full implementations follow the same pattern as HomeScreen and LoginScreen
 */

// components/screens/app/AppointmentsScreen.tsx
import React from 'react';
import { View, Text } from 'react-native';

export default function AppointmentsScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Appointments Screen - Implementation pending</Text>
    </View>
  );
}

// components/screens/app/DoctorsScreen.tsx
import React from 'react';
import { View, Text } from 'react-native';

export default function DoctorsScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Doctors Screen - Implementation pending</Text>
    </View>
  );
}

// components/screens/app/ChatScreen.tsx
import React from 'react';
import { View, Text } from 'react-native';

export default function ChatScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Chat Screen - Implementation pending</Text>
    </View>
  );
}

// components/screens/app/ProfileScreen.tsx
import React from 'react';
import { View, Text } from 'react-native';

export default function ProfileScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Profile Screen - Implementation pending</Text>
    </View>
  );
}

// components/screens/auth/SignUpScreen.tsx
import React from 'react';
import { View, Text } from 'react-native';

export default function SignUpScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Sign Up Screen - Implementation pending</Text>
    </View>
  );
}

// components/screens/SplashScreen.tsx
import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { COLORS } from '@constants/index';

export default function SplashScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.primary }}>
      <Text style={{ fontSize: 48, marginBottom: 20 }}>⚕️</Text>
      <Text style={{ fontSize: 24, color: COLORS.white, marginBottom: 20 }}>
        Hospital Scheduler
      </Text>
      <ActivityIndicator size=\"large\" color={COLORS.white} />
    </View>
  );
}

/**
 * REUSABLE UI COMPONENTS
 * These components are used throughout the app
 */

// components/common/Button.tsx
import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '@constants/index';

interface ButtonProps {
  text: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
}

export function Button({
  text,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
}: ButtonProps) {
  const variants = {
    primary: {
      backgroundColor: COLORS.primary,
      textColor: COLORS.white,
    },
    secondary: {
      backgroundColor: COLORS.secondary,
      textColor: COLORS.white,
    },
    outline: {
      backgroundColor: 'transparent',
      textColor: COLORS.primary,
      borderColor: COLORS.primary,
      borderWidth: 1,
    },
  };

  const style = variants[variant];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={{
        paddingVertical: SPACING.md,
        paddingHorizontal: SPACING.lg,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled || loading ? 0.5 : 1,
        ...style,
      }}
    >
      {loading ? (
        <ActivityIndicator color={style.textColor} size=\"small\" />
      ) : (
        <Text
          style={{
            fontSize: TYPOGRAPHY.body,
            fontFamily: TYPOGRAPHY.button,
            color: style.textColor,
          }}
        >
          {text}
        </Text>
      )}
    </TouchableOpacity>
  );
}

// components/common/Card.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { COLORS, SPACING, SHADOWS } from '@constants/index';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
}

export function Card({ children, style, elevated = true }: CardProps) {
  return (
    <View
      style={{
        backgroundColor: COLORS.white,
        borderRadius: 12,
        padding: SPACING.md,
        ...(elevated && SHADOWS.md),
        ...style,
      }}
    >
      {children}
    </View>
  );
}

// components/common/Input.tsx
import React from 'react';
import { TextInput, View, Text } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '@constants/index';

interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  icon?: string;
  secureTextEntry?: boolean;
  keyboardType?: string;
}

export function Input({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  icon,
  secureTextEntry = false,
  keyboardType = 'default',
}: InputProps) {
  return (
    <View>
      {label && (
        <Text
          style={{
            fontSize: TYPOGRAPHY.bodySmall,
            fontFamily: TYPOGRAPHY.button,
            color: COLORS.black,
            marginBottom: SPACING.sm,
          }}
        >
          {label}
        </Text>
      )}
      <View
        style={{
          borderWidth: 1,
          borderColor: error ? COLORS.danger : COLORS.gray300,
          borderRadius: 8,
          paddingHorizontal: SPACING.md,
          paddingVertical: SPACING.md,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        {icon && <Text style={{ marginRight: SPACING.sm }}>{icon}</Text>}
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={COLORS.gray400}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          style={{
            flex: 1,
            fontFamily: TYPOGRAPHY.body,
            color: COLORS.black,
            fontSize: TYPOGRAPHY.body,
          }}
        />
      </View>
      {error && (
        <Text
          style={{
            fontSize: TYPOGRAPHY.caption,
            fontFamily: TYPOGRAPHY.body,
            color: COLORS.danger,
            marginTop: SPACING.xs,
          }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

/**
 * COMPONENT ARCHITECTURE:
 * - Each component is self-contained
 * - Props interface defines all parameters
 * - Supports customization via props
 * - Uses theme constants for consistency
 * - Can be composed together
 * 
 * USAGE EXAMPLE:
 * <Button
 *   text=\"Book Appointment\"
 *   onPress={() => navigation.navigate('Booking')}
 *   variant=\"primary\"
 * />
 */

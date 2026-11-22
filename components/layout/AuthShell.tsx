import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '@components/ui/BrandLogo';
import { colors, radius, spacing, typography } from '@constants/theme';

const benefits = [
  { icon: 'shield-checkmark-outline' as const, text: 'Verified doctors, hospitals and schedules' },
  { icon: 'calendar-outline' as const, text: 'Appointments, messages and records in one place' },
  { icon: 'book-outline' as const, text: 'Educational health information with cited sources' },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 960;

  const form = (
    <View
      style={{
        width: '100%',
        maxWidth: 460,
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.xl,
      }}
    >
      <Text style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 28, letterSpacing: -0.5 }}>
        {title}
      </Text>
      <Text
        style={{
          color: colors.textSecondary,
          fontFamily: typography.bodyRegular,
          fontSize: 14,
          lineHeight: 20,
          marginTop: spacing.xs,
          marginBottom: spacing.xl,
        }}
      >
        {subtitle}
      </Text>
      {children}
      {footer ? <View style={{ marginTop: spacing.lg }}>{footer}</View> : null}
    </View>
  );

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.background }}>
        <LinearGradient
          colors={[colors.primary, '#1E40AF', colors.secondaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: '46%', padding: spacing.xxxl, justifyContent: 'space-between' }}
        >
          <BrandLogo light />
          <View style={{ gap: spacing.lg }}>
            <Text style={{ color: colors.white, fontFamily: typography.headingBold, fontSize: 38, lineHeight: 46, letterSpacing: -0.8 }}>
              Care that fits{'\n'}your schedule.
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.82)', fontFamily: typography.bodyRegular, fontSize: 15, lineHeight: 22, maxWidth: 420 }}>
              Find the right doctor, compare hospitals, learn about conditions and book a visit without the waiting-room
              guesswork.
            </Text>
            <View style={{ gap: spacing.md, marginTop: spacing.sm }}>
              {benefits.map((benefit) => (
                <View key={benefit.text} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: radius.md,
                      backgroundColor: 'rgba(255,255,255,0.14)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name={benefit.icon} size={18} color={colors.white} />
                  </View>
                  <Text style={{ flex: 1, color: 'rgba(255,255,255,0.9)', fontFamily: typography.bodyRegular, fontSize: 14 }}>
                    {benefit.text}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontFamily: typography.bodyRegular, fontSize: 12 }}>
            Private by design. Your health information is never shared without permission.
          </Text>
        </LinearGradient>

        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.xxl,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {form}
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <LinearGradient
          colors={[colors.primary, colors.secondaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingTop: insets.top + spacing.lg,
            paddingBottom: spacing.xxl,
            paddingHorizontal: spacing.lg,
            borderBottomLeftRadius: radius.xxl,
            borderBottomRightRadius: radius.xxl,
          }}
        >
          <BrandLogo light />
          <Text
            style={{
              color: colors.white,
              fontFamily: typography.headingBold,
              fontSize: 26,
              lineHeight: 32,
              marginTop: spacing.xl,
              letterSpacing: -0.5,
            }}
          >
            Care that fits your schedule.
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.82)', fontFamily: typography.bodyRegular, fontSize: 14, marginTop: spacing.xs }}>
            Find doctors, compare hospitals and book visits.
          </Text>
        </LinearGradient>

        <View style={{ padding: spacing.lg, marginTop: -spacing.lg }}>{form}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

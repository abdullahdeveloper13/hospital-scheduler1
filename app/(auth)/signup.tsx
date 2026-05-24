import React from 'react';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { BrandLogo } from '@components/ui/BrandLogo';
import { useToast } from '@components/ui/Toast';
import { useSignUp } from '@hooks/useAuthSession';
import { colors, radius, spacing, typography } from '@constants/theme';

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email('Enter a valid email'),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Use at least one uppercase letter')
    .regex(/[0-9]/, 'Use at least one number'),
});

type FormData = z.infer<typeof schema>;

export default function SignupScreen() {
  const mutation = useSignUp();
  const { showToast } = useToast();

  const { control, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        email: values.email,
        password: values.password,
        fullName: values.fullName,
        role: 'patient',
      });
      showToast({ type: 'success', title: 'Account created', message: 'Check your email to verify your account.' });
      router.replace('/(auth)/login');
    } catch (error: any) {
      showToast({ type: 'error', title: 'Signup failed', message: error.message ?? 'Please try again.' });
    }
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: colors.background }}
    >
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: radius.lg,
          padding: spacing.xl,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          shadowColor: '#0F172A',
          shadowOpacity: 0.08,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 12 },
          elevation: 3,
        }}
      >
        <BrandLogo />
        <Text
          style={{
            fontFamily: typography.headingSemiBold,
            fontSize: 28,
            marginBottom: spacing.xs,
            marginTop: spacing.xl,
            color: colors.textPrimary,
          }}
        >
          Create account
        </Text>
        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, marginBottom: spacing.xl }}>
          Book care, talk to doctors, and keep every visit organized.
        </Text>
        <Link href="/(auth)/doctor-signup" asChild>
          <Pressable
            style={{
              marginBottom: spacing.lg,
              padding: spacing.md,
              borderRadius: radius.md,
              backgroundColor: '#ECFDF5',
              borderWidth: 1,
              borderColor: '#99F6E4',
            }}
          >
            <Text style={{ color: colors.secondary, fontFamily: typography.headingSemiBold }}>
              Are you a doctor? Sign Up
            </Text>
          </Pressable>
        </Link>
        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <AppInput
              label="Full Name"
              value={field.value}
              onChangeText={field.onChange}
              error={formState.errors.fullName?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <AppInput
              label="Email"
              value={field.value}
              onChangeText={field.onChange}
              keyboardType="email-address"
              error={formState.errors.email?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <AppInput
              label="Password"
              value={field.value}
              onChangeText={field.onChange}
              secureTextEntry
              error={formState.errors.password?.message}
            />
          )}
        />

        <View style={{ marginTop: spacing.md }}>
          <AppButton title="Sign Up" onPress={onSubmit} loading={mutation.isPending} />
        </View>

        <View style={{ marginTop: spacing.xl, alignItems: 'center' }}>
          <Link href="/(auth)/login" asChild>
            <Pressable>
              <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium }}>
                Already have an account? Login
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

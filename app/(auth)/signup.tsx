import React from 'react';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pressable, Text, View } from 'react-native';
import { AuthShell } from '@components/layout/AuthShell';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { useToast } from '@components/ui/Toast';
import { useSignUp } from '@hooks/useAuthSession';
import { colors, radius, spacing, typography } from '@constants/theme';

const schema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name'),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type FormData = z.infer<typeof schema>;

export default function SignupScreen() {
  const mutation = useSignUp();
  const { showToast } = useToast();
  const { control, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        email: values.email,
        password: values.password,
        fullName: values.fullName,
      });
      showToast({
        type: 'success',
        title: 'Account created',
        message: 'Check your inbox if confirmation is required, then sign in.',
      });
      router.replace('/login' as never);
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not create account', message: error?.message ?? 'Please try again.' });
    }
  });

  return (
    <AuthShell
      title="Create your account"
      subtitle="Book appointments, follow your care and keep every visit organized."
      footer={
        <View style={{ gap: spacing.md }}>
          <Link href={'/doctor-signup' as never} asChild>
            <Pressable
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing.sm,
                padding: spacing.md,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.secondary,
                backgroundColor: colors.secondarySoft,
              }}
            >
              <Text style={{ color: colors.secondaryDark, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                I am a doctor — apply to join
              </Text>
            </Pressable>
          </Link>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
            <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13 }}>
              Already have an account?
            </Text>
            <Link href={'/login' as never} asChild>
              <Pressable>
                <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium, fontSize: 13 }}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      }
    >
      <Controller
        control={control}
        name="fullName"
        render={({ field }) => (
          <AppInput
            label="Full name"
            value={field.value}
            onChangeText={field.onChange}
            autoCapitalize="words"
            autoComplete="name"
            leftIcon="person-outline"
            placeholder="Your full name"
            error={formState.errors.fullName?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <AppInput
            label="Email address"
            value={field.value}
            onChangeText={field.onChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            leftIcon="mail-outline"
            placeholder="you@example.com"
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
            autoCapitalize="none"
            leftIcon="lock-closed-outline"
            placeholder="At least 8 characters"
            hint="Use 8+ characters with an uppercase letter and a number."
            error={formState.errors.password?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field }) => (
          <AppInput
            label="Confirm password"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            autoCapitalize="none"
            leftIcon="shield-checkmark-outline"
            placeholder="Re-enter your password"
            error={formState.errors.confirmPassword?.message}
            onSubmitEditing={onSubmit}
          />
        )}
      />
      <View style={{ marginTop: spacing.sm }}>
        <AppButton
          title="Create account"
          onPress={onSubmit}
          loading={mutation.isPending}
          fullWidth
          size="lg"
          icon="arrow-forward"
          iconPosition="right"
        />
      </View>
    </AuthShell>
  );
}

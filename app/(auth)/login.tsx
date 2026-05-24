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
import { useSignIn } from '@hooks/useAuthSession';
import { colors, radius, spacing, typography } from '@constants/theme';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters'),
});

type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const signInMutation = useSignIn();
  const { showToast } = useToast();
  const { control, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await signInMutation.mutateAsync(values);
      showToast({ type: 'success', title: 'Welcome back', message: 'You are signed in.' });
      router.replace('/(tabs)');
    } catch (error: any) {
      showToast({ type: 'error', title: 'Login failed', message: error.message ?? 'Please try again.' });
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
          Welcome back
        </Text>
        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, marginBottom: spacing.xl }}>
          Sign in to manage appointments, chats, and hospital activity.
        </Text>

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
          <AppButton title="Login" onPress={onSubmit} loading={signInMutation.isPending} />
        </View>

        <View style={{ marginTop: spacing.xl, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Link href="/(auth)/signup" asChild>
            <Pressable>
              <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium }}>Create account</Text>
            </Pressable>
          </Link>
          <Link href="/(auth)/forgot-password" asChild>
            <Pressable>
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyMedium }}>Forgot password</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

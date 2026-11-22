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
import { useSignIn } from '@hooks/useAuthSession';
import { colors, spacing, typography } from '@constants/theme';
import { homeForRole } from '@utils/navigation';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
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
      const user = await signInMutation.mutateAsync(values);
      showToast({ type: 'success', title: 'Welcome back', message: `Signed in as ${user.full_name}.` });
      router.replace(homeForRole(user.role) as never);
    } catch (error: any) {
      showToast({ type: 'error', title: 'Sign in failed', message: error?.message ?? 'Please try again.' });
    }
  });

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage appointments, messages and your care profile."
      footer={
        <View style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
            <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13 }}>
              New to CareSlot?
            </Text>
            <Link href={'/signup' as never} asChild>
              <Pressable>
                <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium, fontSize: 13 }}>Create an account</Text>
              </Pressable>
            </Link>
          </View>
          <Link href={'/forgot-password' as never} asChild>
            <Pressable style={{ alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                Forgot your password?
              </Text>
            </Pressable>
          </Link>
        </View>
      }
    >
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
            autoComplete="password"
            leftIcon="lock-closed-outline"
            placeholder="Enter your password"
            error={formState.errors.password?.message}
            onSubmitEditing={onSubmit}
          />
        )}
      />
      <View style={{ marginTop: spacing.sm }}>
        <AppButton
          title="Sign in"
          onPress={onSubmit}
          loading={signInMutation.isPending}
          fullWidth
          size="lg"
          icon="arrow-forward"
          iconPosition="right"
        />
      </View>
    </AuthShell>
  );
}

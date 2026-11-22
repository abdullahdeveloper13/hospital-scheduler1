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
import { sendPasswordReset } from '@services/supabaseAuthService';
import { colors, spacing, typography } from '@constants/theme';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const { showToast } = useToast();
  const { control, handleSubmit, formState, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });
  const [loading, setLoading] = React.useState(false);

  const onSubmit = handleSubmit(async (values) => {
    try {
      setLoading(true);
      await sendPasswordReset(values.email);
      showToast({
        type: 'success',
        title: 'Check your inbox',
        message: 'If an account exists for that email, a reset link is on its way.',
      });
      reset({ email: '' });
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not send reset link', message: error?.message ?? 'Please try again.' });
    } finally {
      setLoading(false);
    }
  });

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email linked to your account and we will send a secure reset link."
      footer={
        <Pressable onPress={() => router.replace('/login' as never)} style={{ alignItems: 'center' }}>
          <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium, fontSize: 13 }}>Back to sign in</Text>
        </Pressable>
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
            onSubmitEditing={onSubmit}
          />
        )}
      />
      <View style={{ marginTop: spacing.sm }}>
        <AppButton title="Send reset link" onPress={onSubmit} loading={loading} fullWidth size="lg" icon="paper-plane-outline" />
      </View>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: spacing.lg, lineHeight: 18 }}>
        For security, we do not reveal whether an email is registered. If you do not see the message, check your spam
        folder.
      </Text>
    </AuthShell>
  );
}

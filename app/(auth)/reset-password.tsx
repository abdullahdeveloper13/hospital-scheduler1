import React, { useEffect, useState } from 'react';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { supabase } from '@supabase/client';
import { AuthShell } from '@components/layout/AuthShell';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { useToast } from '@components/ui/Toast';
import { colors, spacing, typography } from '@constants/theme';

export default function ResetPasswordScreen() {
  const { showToast } = useToast();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const hydrateRecoverySession = async () => {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (!initialUrl) {
          if (mounted) setSessionReady(true);
          return;
        }

        const parsed = Linking.parse(initialUrl);
        const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;
        const accessToken = typeof parsed.queryParams?.access_token === 'string' ? parsed.queryParams.access_token : null;
        const refreshToken = typeof parsed.queryParams?.refresh_token === 'string' ? parsed.queryParams.refresh_token : null;

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          if (error) throw error;
        }
      } catch (error: any) {
        showToast({
          type: 'error',
          title: 'Reset link problem',
          message: error?.message ?? 'Request a new password reset email.',
        });
      } finally {
        if (mounted) setSessionReady(true);
      }
    };

    hydrateRecoverySession();

    return () => {
      mounted = false;
    };
  }, []);

  const onUpdatePassword = async () => {
    if (newPassword.length < 8) {
      showToast({ type: 'error', title: 'Password too short', message: 'Use at least 8 characters.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast({ type: 'error', title: 'Passwords do not match', message: 'Enter the same password twice.' });
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      showToast({ type: 'success', title: 'Password updated', message: 'Sign in with your new password.' });
      router.replace('/login' as never);
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not update password', message: error?.message ?? 'Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle={
        sessionReady
          ? 'Your reset link is verified. Set a strong password to secure your account.'
          : 'Verifying your secure reset link…'
      }
    >
      <AppInput
        label="New password"
        value={newPassword}
        onChangeText={setNewPassword}
        secureTextEntry
        autoCapitalize="none"
        leftIcon="lock-closed-outline"
        hint="Use 8+ characters with an uppercase letter and a number."
      />
      <AppInput
        label="Confirm new password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
        leftIcon="shield-checkmark-outline"
        onSubmitEditing={onUpdatePassword}
      />
      <View style={{ marginTop: spacing.sm }}>
        <AppButton
          title={sessionReady ? 'Update password' : 'Verifying link…'}
          onPress={onUpdatePassword}
          loading={loading}
          disabled={!sessionReady}
          fullWidth
          size="lg"
        />
      </View>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: spacing.lg }}>
        If your link has expired, request a new one from the sign-in screen.
      </Text>
    </AuthShell>
  );
}

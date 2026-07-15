import React, { useEffect, useState } from 'react';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { supabase } from '@supabase/client';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function ResetPasswordScreen() {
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
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
        }
      } catch (error: any) {
        Alert.alert('Reset link problem', error.message ?? 'Please request a new password reset email.');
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
      Alert.alert('Password too short', 'Use at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please enter the same password twice.');
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      Alert.alert('Password updated', 'You can now sign in with your new password.');
      router.replace('/(auth)/login');
    } catch (error: any) {
      Alert.alert('Could not update password', error.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: colors.background }}>
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: radius.lg,
          padding: spacing.xl,
          borderWidth: 1,
          borderColor: '#E2E8F0',
        }}
      >
        <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, color: colors.textPrimary, marginBottom: spacing.xs }}>
          Reset password
        </Text>
        <Text style={{ fontFamily: typography.bodyRegular, color: colors.textSecondary, marginBottom: spacing.lg }}>
          {sessionReady
            ? 'Choose a new password for your account.'
            : 'Opening your secure reset link...'}
        </Text>

        <AppInput
          label="New password"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
        />
        <AppInput
          label="Confirm password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />
        <AppButton title="Update Password" onPress={onUpdatePassword} loading={loading} disabled={!sessionReady} />
      </View>
    </View>
  );
}

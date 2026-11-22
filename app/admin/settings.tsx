import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { AppInput } from '@components/ui/AppInput';
import { AppButton } from '@components/ui/AppButton';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { useUpdateProfile } from '@hooks/useAuthSession';
import { updatePassword } from '@services/supabaseAuthService';
import { colors, spacing, typography } from '@constants/theme';

export default function AdminSettingsScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const updateProfile = useUpdateProfile();
  const [form, setForm] = useState({ fullName: '', phone: '', avatarUrl: '' });
  const [password, setPassword] = useState({ next: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setForm({
      fullName: user?.full_name ?? '',
      phone: user?.phone ?? '',
      avatarUrl: user?.avatar_url ?? '',
    });
  }, [user?.id]);

  const saveProfile = () => {
    if (!form.fullName.trim()) {
      showToast({ type: 'error', title: 'Name required', message: 'Enter your full name.' });
      return;
    }
    updateProfile.mutate(
      { fullName: form.fullName, phone: form.phone || null, avatarUrl: form.avatarUrl || null },
      {
        onSuccess: () => showToast({ type: 'success', title: 'Profile saved', message: 'Your account details are updated.' }),
        onError: (error: any) => showToast({ type: 'error', title: 'Could not save profile', message: error?.message ?? 'Try again.' }),
      }
    );
  };

  const savePassword = async () => {
    if (password.next.length < 6) {
      showToast({ type: 'error', title: 'Password too short', message: 'Use at least 6 characters.' });
      return;
    }
    if (password.next !== password.confirm) {
      showToast({ type: 'error', title: 'Passwords do not match', message: 'Re-enter the same password.' });
      return;
    }
    setSavingPassword(true);
    try {
      await updatePassword(password.next);
      setPassword({ next: '', confirm: '' });
      showToast({ type: 'success', title: 'Password changed', message: 'Use your new password next time you sign in.' });
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not change password', message: error?.message ?? 'Try again.' });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Account settings" subtitle="Manage your administrator profile and security." />

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg }}>
          <Avatar name={form.fullName || user?.full_name} uri={form.avatarUrl || user?.avatar_url} size={54} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 16 }}>
              {form.fullName || user?.full_name}
            </Text>
            <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
              {user?.email ?? 'No email on record'}
            </Text>
          </View>
        </View>
        <AppInput label="Full name" value={form.fullName} onChangeText={(value) => setForm((prev) => ({ ...prev, fullName: value }))} />
        <AppInput label="Phone" value={form.phone} onChangeText={(value) => setForm((prev) => ({ ...prev, phone: value }))} keyboardType="phone-pad" placeholder="Optional" />
        <AppInput label="Avatar URL" value={form.avatarUrl} onChangeText={(value) => setForm((prev) => ({ ...prev, avatarUrl: value }))} autoCapitalize="none" placeholder="https://…" />
        <AppButton title="Save profile" onPress={saveProfile} loading={updateProfile.isPending} fullWidth />
      </Card>

      <Card>
        <Text style={sectionTitle}>Change password</Text>
        <Text style={bodyText}>Choose a strong password you do not use anywhere else.</Text>
        <View style={{ height: spacing.md }} />
        <AppInput label="New password" value={password.next} onChangeText={(value) => setPassword((prev) => ({ ...prev, next: value }))} secureTextEntry />
        <AppInput label="Confirm new password" value={password.confirm} onChangeText={(value) => setPassword((prev) => ({ ...prev, confirm: value }))} secureTextEntry />
        <AppButton title="Update password" variant="outline" onPress={savePassword} loading={savingPassword} fullWidth />
      </Card>

      <Card>
        <Text style={sectionTitle}>About</Text>
        <Row label="Application" value="MediCare Scheduler" />
        <Row label="Version" value={Constants.expoConfig?.version ?? '1.0.0'} />
        <Row label="Environment" value={Constants.expoConfig?.extra?.env ?? 'production'} />
        <Row label="Backend" value="Supabase (Postgres + RLS)" />
      </Card>

      <Card>
        <Text style={sectionTitle}>Security</Text>
        <Text style={bodyText}>
          Sessions are protected by Supabase authentication. Administrative actions are recorded in the activity log for accountability.
        </Text>
      </Card>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, gap: spacing.md }}>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13, flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}

const sectionTitle = {
  color: colors.textPrimary,
  fontFamily: typography.headingSemiBold,
  fontSize: 15,
  marginBottom: spacing.sm,
} as const;

const bodyText = {
  color: colors.textSecondary,
  fontFamily: typography.bodyRegular,
  fontSize: 13,
  lineHeight: 19,
} as const;

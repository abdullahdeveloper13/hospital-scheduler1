import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { useSignOut } from '@hooks/useAuthSession';
import { updateProfile } from '@services/healthcareService';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function ProfileTab() {
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);
  const signOut = useSignOut();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState('');

  const saveProfile = useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      if (user) setUser({ ...user, full_name: fullName });
      showToast({ type: 'success', title: 'Profile saved', message: 'Your profile was updated.' });
    },
    onError: (error: Error) => showToast({ type: 'error', title: 'Profile failed', message: error.message }),
  });

  const handleSignOut = async () => {
    try {
      await signOut.mutateAsync();
      showToast({ type: 'success', title: 'Signed out', message: 'Your session has ended.' });
    } catch (error: any) {
      showToast({ type: 'error', title: 'Sign out failed', message: error.message ?? 'Please try again.' });
    }
  };

  return (
    <DashboardLayout title="Profile">
      <View style={{ backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: '#E2E8F0' }}>
        <Text style={{ fontFamily: typography.headingSemiBold, color: colors.textPrimary, fontSize: 22 }}>
          {user?.full_name ?? 'Guest user'}
        </Text>
        <Text style={{ marginTop: spacing.xs, color: colors.textSecondary }}>{user?.email ?? '-'}</Text>
        <Text style={{ marginBottom: spacing.xl, marginTop: spacing.xs, color: colors.textSecondary }}>Role: {user?.role ?? 'guest'}</Text>

        <AppInput label="Full Name" value={fullName} onChangeText={setFullName} />
        <AppInput label="Phone" value={phone} onChangeText={setPhone} />
        {user?.role === 'doctor' && (
          <View style={{ marginBottom: spacing.lg }}>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold }}>Doctor profile</Text>
            <Text style={{ color: colors.textSecondary, marginTop: spacing.xs }}>
              Qualifications, ratings, experience, hospital, specialization, and consultation details are managed from the doctors table.
            </Text>
          </View>
        )}
        <AppButton
          title="Save Changes"
          loading={saveProfile.isPending}
          disabled={!user?.id || !fullName.trim()}
          onPress={() => saveProfile.mutate({ userId: user!.id, fullName, phone })}
        />
        <View style={{ height: spacing.md }} />
        <AppButton title="Sign out" onPress={handleSignOut} loading={signOut.isPending} variant="secondary" />
      </View>
    </DashboardLayout>
  );
}

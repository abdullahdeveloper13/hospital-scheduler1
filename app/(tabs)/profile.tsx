import React from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@components/ui/AppButton';
import { BrandLogo } from '@components/ui/BrandLogo';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { useSignOut } from '@hooks/useAuthSession';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function ProfileTab() {
  const user = useSessionStore((s) => s.user);
  const signOut = useSignOut();
  const { showToast } = useToast();

  const handleSignOut = async () => {
    try {
      await signOut.mutateAsync();
      showToast({ type: 'success', title: 'Signed out', message: 'Your session has ended.' });
    } catch (error: any) {
      showToast({ type: 'error', title: 'Sign out failed', message: error.message ?? 'Please try again.' });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
      <BrandLogo compact />
      <Text style={{ marginTop: spacing.md, fontFamily: typography.headingSemiBold, fontSize: 26, color: colors.textPrimary }}>
        Profile
      </Text>
      <View
        style={{
          marginTop: spacing.xl,
          backgroundColor: colors.card,
          borderRadius: radius.md,
          padding: spacing.lg,
          borderWidth: 1,
          borderColor: '#E2E8F0',
        }}
      >
        <Text style={{ fontFamily: typography.headingSemiBold, color: colors.textPrimary, fontSize: 20 }}>
          {user?.full_name ?? 'Guest user'}
        </Text>
        <Text style={{ marginTop: spacing.xs, color: colors.textSecondary }}>{user?.email ?? '-'}</Text>
        <Text style={{ marginBottom: spacing.xl, marginTop: spacing.xs, color: colors.textSecondary }}>
          Role: {user?.role ?? 'guest'}
        </Text>
        <AppButton title="Sign out" onPress={handleSignOut} loading={signOut.isPending} variant="secondary" />
      </View>
    </View>
  );
}

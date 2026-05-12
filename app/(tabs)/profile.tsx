import React from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@components/ui/AppButton';
import { useSessionStore } from '@store/useSessionStore';
import { useSignOut } from '@hooks/useAuthSession';
import { colors, spacing, typography } from '@constants/theme';

export default function ProfileTab() {
  const user = useSessionStore((s) => s.user);
  const signOut = useSignOut();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 26, color: colors.textPrimary }}>Profile</Text>
      <Text style={{ marginTop: spacing.md, color: colors.textSecondary }}>
        {user?.full_name ?? 'Guest user'}
      </Text>
      <Text style={{ marginBottom: spacing.xl, marginTop: spacing.xs, color: colors.textSecondary }}>{user?.email ?? '-'}</Text>
      <AppButton title="Sign out" onPress={() => signOut.mutate()} variant="secondary" />
    </View>
  );
}

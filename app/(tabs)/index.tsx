import React from 'react';
import { Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { GlassCard } from '@components/ui/GlassCard';
import { useSessionStore } from '@store/useSessionStore';
import { colors, spacing, typography } from '@constants/theme';

export default function HomeTab() {
  const user = useSessionStore((s) => s.user);

  return (
    <DashboardLayout title={`${labelRole(user?.role)} Dashboard`}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, color: colors.textPrimary }}>
        Welcome, {user?.full_name ?? 'User'}
      </Text>
      <Text style={{ marginTop: spacing.sm, fontFamily: typography.bodyRegular, color: colors.textSecondary }}>
        Manage healthcare requests, notifications, support, and profile updates from one responsive dashboard.
      </Text>

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <GlassCard>
          <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 20, color: colors.textPrimary }}>
            Role-based workspace
          </Text>
          <Text style={{ marginTop: spacing.sm, color: colors.textSecondary, fontFamily: typography.bodyRegular }}>
            Your available pages change automatically for users, doctors, admins, and superadmins.
          </Text>
        </GlassCard>
        <GlassCard>
          <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 20, color: colors.textPrimary }}>
            Notifications and activity
          </Text>
          <Text style={{ marginTop: spacing.sm, color: colors.textSecondary, fontFamily: typography.bodyRegular }}>
            The header bell tracks unread updates, and admin dashboards expose the correct activity logs.
          </Text>
        </GlassCard>
      </View>
    </DashboardLayout>
  );
}

function labelRole(role?: string) {
  if (role === 'superadmin') return 'Superadmin';
  if (role === 'admin') return 'Admin';
  if (role === 'doctor') return 'Doctor';
  return 'User';
}

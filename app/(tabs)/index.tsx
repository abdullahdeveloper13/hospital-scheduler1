import React from 'react';
import { Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { useQuery } from '@tanstack/react-query';
import { useSessionStore } from '@store/useSessionStore';
import { getAdminDashboard } from '@services/supabaseAdminService';
import { colors, spacing, typography } from '@constants/theme';

export default function HomeTab() {
  const user = useSessionStore((s) => s.user);
  const isAdminWorkspace = user?.role === 'admin' || user?.role === 'superadmin';
  const dashboard = useQuery({
    queryKey: ['home-stats', user?.role],
    enabled: isAdminWorkspace,
    queryFn: () => getAdminDashboard(user!.role),
  });
  const dashboardUsers = dashboard.data?.users ?? [];
  const dashboardActivities = dashboard.data?.activities ?? [];
  const totalUsers = dashboardUsers.filter((item) => item.role === 'patient').length;
  const totalDoctors = dashboardUsers.filter((item) => item.role === 'doctor').length;
  const totalAdmins = dashboardUsers.filter((item) => item.role === 'admin').length;
  const totalSuperadmins = dashboardUsers.filter((item) => item.role === 'superadmin').length;
  const totalPayments = dashboardActivities.filter((item) => item.action.includes('payment')).length;
  const totalChats = dashboardActivities.filter((item) => item.action.includes('chat')).length;
  const totalAppointments = dashboardActivities.filter((item) => item.action.includes('appointment')).length;
  const totalTickets = dashboardActivities.filter((item) => item.action.includes('ticket')).length;
  const totalChatsCreated = dashboardActivities.filter((item) => item.action === 'chat_created').length;

  const stats = isAdminWorkspace
    ? [
        { label: 'Total users', value: totalUsers },
        { label: 'Total doctors', value: totalDoctors },
        { label: 'Total payments', value: totalPayments },
        { label: 'Total chats', value: totalChats },
        { label: 'Total appointments', value: totalAppointments },
        { label: 'Total tickets', value: totalTickets },
        { label: 'Total chats created', value: totalChatsCreated },
        ...(user?.role === 'superadmin'
          ? [
              { label: 'Total admins', value: totalAdmins },
              { label: 'Total superadmins', value: totalSuperadmins },
            ]
          : []),
      ]
    : [];

  return (
    <DashboardLayout>
      {isAdminWorkspace ? (
        <View style={{ gap: spacing.md }}>
          <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, color: colors.textPrimary }}>
            Welcome, {user?.full_name ?? 'User'}
          </Text>
          <Text style={{ fontFamily: typography.bodyRegular, color: colors.textSecondary }}>
            Live overview of the workspace. Counts update from the current admin data.
          </Text>
          <View style={{ gap: spacing.md, marginTop: spacing.md }}>
            {stats.map((item) => (
              <StatCard key={item.label} label={item.label} value={item.value} />
            ))}
          </View>
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, color: colors.textPrimary }}>
            Welcome, {user?.full_name ?? 'User'}
          </Text>
          <Text style={{ fontFamily: typography.bodyRegular, color: colors.textSecondary }}>
            Manage appointments, doctors, support, and your profile from one place.
          </Text>
        </View>
      )}
    </DashboardLayout>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 18, padding: spacing.lg, borderWidth: 1, borderColor: '#E2E8F0' }}>
      <Text style={{ fontFamily: typography.bodyMedium, fontSize: 16, color: colors.textSecondary }}>{label}</Text>
      <Text style={{ marginTop: spacing.sm, fontFamily: typography.headingSemiBold, fontSize: 34, color: colors.textPrimary }}>
        {value}
      </Text>
    </View>
  );
}

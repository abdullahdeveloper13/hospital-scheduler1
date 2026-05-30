import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollView, Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { getMyAppointments } from '@services/supabaseAppointmentService';
import { useSessionStore } from '@store/useSessionStore';
import { colors, spacing, typography } from '@constants/theme';
import { EmptyState } from '@components/ui/EmptyState';

export default function AppointmentsTab() {
  const user = useSessionStore((s) => s.user);

  const { data = [], isLoading } = useQuery({
    queryKey: ['appointments', user?.id],
    enabled: !!user,
    queryFn: () => getMyAppointments(user!.id, user!.role === 'doctor' ? 'doctor' : 'patient'),
  });

  return (
    <DashboardLayout>
      <View style={{ gap: spacing.lg }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 26, color: colors.textPrimary }}>Appointments</Text>
      {isLoading ? (
        <Text style={{ marginTop: spacing.md, color: colors.textSecondary }}>Loading appointments...</Text>
      ) : data.length === 0 ? (
        <EmptyState title="No appointments" subtitle="Book your first consultation to see it here." />
      ) : (
        <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
          {data.map((a) => (
            <View key={a.id} style={{ backgroundColor: '#fff', borderRadius: 16, padding: spacing.md }}>
              <Text style={{ fontFamily: typography.bodyMedium, color: colors.textPrimary }}>{a.status.toUpperCase()}</Text>
              <Text style={{ marginTop: spacing.xs, color: colors.textSecondary }}>{new Date(a.starts_at).toLocaleString()}</Text>
            </View>
          ))}
        </View>
      )}
      </View>
    </DashboardLayout>
  );
}

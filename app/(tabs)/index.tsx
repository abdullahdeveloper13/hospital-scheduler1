import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { useSessionStore } from '@store/useSessionStore';
import { getAdminDashboard } from '@services/supabaseAdminService';
import { colors, radius, spacing, typography } from '@constants/theme';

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
  const totalAppointments = dashboardActivities.filter((item) => item.action.includes('appointment')).length;
  const totalTickets = dashboardActivities.filter((item) => item.action.includes('ticket')).length;
  const totalChats = dashboardActivities.filter((item) => item.action.includes('chat')).length;
  const totalPayments = dashboardActivities.filter((item) => item.action.includes('payment')).length;

  return (
    <DashboardLayout>
      <View style={{ gap: spacing.lg }}>
        <View
          style={{
            backgroundColor: colors.darkBackground,
            borderRadius: 28,
            padding: spacing.xl,
            overflow: 'hidden',
          }}
        >
          <Text style={{ color: '#E2E8F0', fontFamily: typography.bodyMedium, textTransform: 'uppercase', letterSpacing: 0.8 }}>
            Welcome back
          </Text>
          <Text style={{ marginTop: spacing.sm, color: '#FFFFFF', fontFamily: typography.headingSemiBold, fontSize: 32, lineHeight: 38 }}>
            {user?.full_name ?? 'User'}, manage care with a clear, modern workflow.
          </Text>
          <Text style={{ marginTop: spacing.sm, color: '#CBD5E1', fontFamily: typography.bodyRegular, lineHeight: 22 }}>
            Book appointments, review diseases, monitor requests, and stay on top of your hospital activity from one place.
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg }}>
            <QuickAction label="Doctors" icon="medkit-outline" onPress={() => router.push('/(tabs)/doctors' as any)} />
            <QuickAction label="Diseases" icon="library-outline" onPress={() => router.push('/(tabs)/diseases' as any)} />
            <QuickAction label="Appointments" icon="calendar-outline" onPress={() => router.push('/(tabs)/appointments' as any)} />
            <QuickAction label="Support" icon="help-circle-outline" onPress={() => router.push('/(tabs)/support' as any)} />
          </View>
        </View>

        {isAdminWorkspace ? (
          <View style={{ gap: spacing.md }}>
            <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 22, color: colors.textPrimary }}>
              Operations snapshot
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
              <StatCard label="Patients" value={totalUsers} />
              <StatCard label="Doctors" value={totalDoctors} />
              <StatCard label="Appointments" value={totalAppointments} />
              <StatCard label="Payments" value={totalPayments} />
              <StatCard label="Chats" value={totalChats} />
              <StatCard label="Tickets" value={totalTickets} />
            </View>
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 22, color: colors.textPrimary }}>
              Today’s care shortcuts
            </Text>
            <View style={{ gap: spacing.md }}>
              <FeatureRow
                title="Find the right doctor"
                description="Browse specialists and request care faster."
                icon="search-outline"
                onPress={() => router.push('/(tabs)/doctors' as any)}
              />
              <FeatureRow
                title="Use the disease library"
                description="Check symptoms, prevention, and likely specialties."
                icon="pulse-outline"
                onPress={() => router.push('/(tabs)/diseases' as any)}
              />
              <FeatureRow
                title="Track your requests"
                description="See doctor responses and appointment activity in one timeline."
                icon="albums-outline"
                onPress={() => router.push('/(tabs)/requests' as any)}
              />
            </View>
          </View>
        )}
      </View>
    </DashboardLayout>
  );
}

function QuickAction({ label, icon, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        minWidth: 112,
        flexGrow: 1,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 18,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      }}
    >
      <Ionicons name={icon} size={20} color="#FFFFFF" />
      <Text style={{ color: '#FFFFFF', fontFamily: typography.bodyMedium }}>{label}</Text>
    </Pressable>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <View
      style={{
        flexGrow: 1,
        minWidth: 150,
        backgroundColor: colors.card,
        borderRadius: 20,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: '#E2E8F0',
      }}
    >
      <Text style={{ fontFamily: typography.bodyMedium, fontSize: 14, color: colors.textSecondary }}>{label}</Text>
      <Text style={{ marginTop: spacing.sm, fontFamily: typography.headingSemiBold, fontSize: 30, color: colors.textPrimary }}>
        {value}
      </Text>
    </View>
  );
}

function FeatureRow({
  title,
  description,
  icon,
  onPress,
}: {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: colors.card,
        borderRadius: 22,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
      }}
    >
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 46,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#EFF6FF',
        }}
      >
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 17 }}>{title}</Text>
        <Text style={{ color: colors.textSecondary, marginTop: 4, lineHeight: 20 }}>{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

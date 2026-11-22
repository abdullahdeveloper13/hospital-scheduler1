import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@components/ui/Screen';
import { SectionHeader } from '@components/ui/SectionHeader';
import { Card } from '@components/ui/Card';
import { StatCard } from '@components/ui/StatCard';
import { Avatar } from '@components/ui/Avatar';
import { Badge, statusTone } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useSessionStore } from '@store/useSessionStore';
import { getAdminDashboard } from '@services/adminService';
import { displayRole } from '@utils/navigation';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function AdminHomeScreen() {
  const user = useSessionStore((s) => s.user);
  const query = useQuery({ queryKey: ['admin-dashboard'], queryFn: getAdminDashboard });
  const data = query.data;

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <LinearGradient
        colors={['#0F172A', '#1E293B', colors.primaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={user?.full_name} uri={user?.avatar_url} size={50} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: 'rgba(255,255,255,0.72)', fontFamily: typography.bodyRegular, fontSize: 12 }}>
              {displayRole(user?.role ?? 'admin')} control center
            </Text>
            <Text numberOfLines={1} style={{ color: colors.white, fontFamily: typography.headingBold, fontSize: 22, letterSpacing: -0.4 }}>
              {user?.full_name ?? 'Administrator'}
            </Text>
          </View>
        </View>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontFamily: typography.bodyRegular, fontSize: 13, lineHeight: 19 }}>
          Monitor platform activity, approve appointments and keep hospital and disease data accurate.
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          <AppButton
            title="Review requests"
            variant="ghost"
            size="sm"
            icon="hourglass-outline"
            textStyle={{ color: colors.white }}
            style={{ borderColor: 'rgba(255,255,255,0.28)', backgroundColor: 'rgba(255,255,255,0.1)' }}
            onPress={() => router.push('/admin/appointments' as never)}
          />
          <AppButton
            title="Activity log"
            variant="ghost"
            size="sm"
            icon="pulse-outline"
            textStyle={{ color: colors.white }}
            style={{ borderColor: 'rgba(255,255,255,0.28)', backgroundColor: 'rgba(255,255,255,0.1)' }}
            onPress={() => router.push('/admin/activity' as never)}
          />
        </View>
      </LinearGradient>

      {query.isLoading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={130} />
          <Skeleton height={130} />
        </View>
      ) : data ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <StatCard label="Patients" value={data.totalPatients} icon="people-outline" tone="primary" />
            <StatCard label="Doctors" value={data.totalDoctors} icon="medkit-outline" tone="secondary" />
            <StatCard label="Hospitals" value={data.totalHospitals} icon="business-outline" tone="success" />
            <StatCard label="Diseases" value={data.totalDiseases} icon="pulse-outline" tone="warning" />
          </View>

          <Card>
            <Text style={sectionTitle}>Appointment pipeline</Text>
            <View style={{ gap: spacing.md }}>
              <PipelineRow label="Pending" value={data.pendingAppointments} total={data.totalAppointments} color={colors.warning} />
              <PipelineRow label="Confirmed" value={data.confirmedAppointments} total={data.totalAppointments} color={colors.primary} />
              <PipelineRow label="Completed" value={data.completedAppointments} total={data.totalAppointments} color={colors.success} />
              <PipelineRow label="Cancelled" value={data.cancelledAppointments} total={data.totalAppointments} color={colors.danger} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.lg }}>
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                {data.totalAppointments} total appointments · {data.totalConversations} conversations
              </Text>
              <AppButton title="View" variant="ghost" size="sm" onPress={() => router.push('/admin/appointments' as never)} />
            </View>
          </Card>

          <View>
            <SectionHeader title="Quick actions" subtitle="Manage the platform" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              <AppButton title="Users" variant="outline" size="sm" icon="people-outline" onPress={() => router.push('/admin/users' as never)} />
              <AppButton title="Doctors" variant="outline" size="sm" icon="medkit-outline" onPress={() => router.push('/admin/doctors' as never)} />
              <AppButton title="Hospitals" variant="outline" size="sm" icon="business-outline" onPress={() => router.push('/admin/hospitals' as never)} />
              <AppButton title="Diseases" variant="outline" size="sm" icon="pulse-outline" onPress={() => router.push('/admin/diseases' as never)} />
            </View>
          </View>

          <View>
            <SectionHeader
              title="Recent users"
              subtitle="Newest accounts on the platform"
              actionLabel="All users"
              onAction={() => router.push('/admin/users' as never)}
            />
            {data.recentUsers.length > 0 ? (
              <Card padded={false}>
                <View style={{ paddingHorizontal: spacing.lg }}>
                  {data.recentUsers.map((recent, index) => (
                    <View key={recent.id}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
                        <Avatar name={recent.full_name} uri={recent.avatar_url} size={38} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                            {recent.full_name}
                          </Text>
                          <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                            {recent.email ?? 'No email on record'}
                          </Text>
                        </View>
                        <Badge label={displayRole(recent.role)} tone={recent.role === 'doctor' ? 'info' : recent.role === 'patient' ? 'success' : 'warning'} size="sm" />
                      </View>
                      {index < data.recentUsers.length - 1 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
                    </View>
                  ))}
                </View>
              </Card>
            ) : (
              <Card>
                <EmptyState icon="people-outline" title="No users yet" subtitle="New accounts will appear here." />
              </Card>
            )}
          </View>

          <View>
            <SectionHeader
              title="Recent activity"
              subtitle="Audit trail of platform changes"
              actionLabel="Full log"
              onAction={() => router.push('/admin/activity' as never)}
            />
            {data.recentActivity.length > 0 ? (
              <Card padded={false}>
                <View style={{ paddingHorizontal: spacing.lg }}>
                  {data.recentActivity.slice(0, 8).map((log, index) => (
                    <View key={log.id}>
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.md }}>
                        <View
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: radius.full,
                            backgroundColor: colors.surfaceMuted,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons name="pulse-outline" size={16} color={colors.textSecondary} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                            {prettifyAction(log.action)}
                          </Text>
                          <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                            {log.user?.full_name ?? 'System'} · {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                          </Text>
                        </View>
                        {log.actor_role ? <Badge label={displayRole(log.actor_role)} tone={statusTone(log.actor_role)} size="sm" /> : null}
                      </View>
                      {index < Math.min(data.recentActivity.length, 8) - 1 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
                    </View>
                  ))}
                </View>
              </Card>
            ) : (
              <Card>
                <EmptyState icon="pulse-outline" title="No activity yet" subtitle="Platform actions will be recorded here." />
              </Card>
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function PipelineRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>{label}</Text>
        <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 12 }}>
          {value} · {percent}%
        </Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceMuted, overflow: 'hidden' }}>
        <View style={{ width: `${percent}%`, height: '100%', backgroundColor: color, borderRadius: 3 }} />
      </View>
    </View>
  );
}

export function prettifyAction(action: string) {
  return action
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

const sectionTitle = {
  color: colors.textPrimary,
  fontFamily: typography.headingSemiBold,
  fontSize: 15,
  marginBottom: spacing.md,
} as const;

import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { format, isSameDay } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@components/ui/Screen';
import { SectionHeader } from '@components/ui/SectionHeader';
import { Card } from '@components/ui/Card';
import { StatCard } from '@components/ui/StatCard';
import { Avatar } from '@components/ui/Avatar';
import { AppButton } from '@components/ui/AppButton';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { AppointmentCard } from '@components/cards/AppointmentCard';
import { useSessionStore } from '@store/useSessionStore';
import { getDoctorByUserId } from '@services/doctorService';
import { getAppointmentCounts, getMyAppointments, getUpcomingAppointments } from '@services/appointmentService';
import { getUnreadMessageCount, listRecentMessages } from '@services/chatService';
import { listDoctorPatients } from '@services/doctorService';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function DoctorHomeScreen() {
  const user = useSessionStore((s) => s.user);

  const doctorQuery = useQuery({
    queryKey: ['doctor-self', user?.id],
    enabled: !!user?.id,
    queryFn: () => getDoctorByUserId(user!.id),
  });

  const appointmentsQuery = useQuery({
    queryKey: ['doctor-appointments', user?.id],
    enabled: !!user?.id,
    queryFn: () => getMyAppointments(user!.id, 'doctor'),
  });

  const countsQuery = useQuery({
    queryKey: ['doctor-appointment-counts', user?.id],
    enabled: !!user?.id,
    queryFn: () => getAppointmentCounts(user!.id, 'doctor'),
  });

  const unreadQuery = useQuery({
    queryKey: ['doctor-unread-messages', user?.id],
    enabled: !!user?.id,
    queryFn: () => getUnreadMessageCount(user!.id, 'doctor'),
  });

  const patientsQuery = useQuery({
    queryKey: ['doctor-patients', user?.id],
    enabled: !!user?.id,
    queryFn: () => listDoctorPatients(user!.id),
  });

  const messagesQuery = useQuery({
    queryKey: ['doctor-recent-messages', user?.id],
    enabled: !!user?.id,
    queryFn: () => listRecentMessages(user!.id, 'doctor', 4),
  });

  const refresh = () => {
    doctorQuery.refetch();
    appointmentsQuery.refetch();
    countsQuery.refetch();
    unreadQuery.refetch();
    patientsQuery.refetch();
    messagesQuery.refetch();
  };

  const doctor = doctorQuery.data;
  const appointments = appointmentsQuery.data ?? [];
  const today = appointments.filter((appointment) => isSameDay(new Date(appointment.starts_at), new Date()));
  const upcoming = appointments
    .filter((appointment) => new Date(appointment.starts_at).getTime() >= Date.now())
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
    .slice(0, 3);

  const firstName = user?.full_name?.split(' ')[0] ?? 'Doctor';

  return (
    <Screen refreshing={appointmentsQuery.isRefetching} onRefresh={refresh}>
      <LinearGradient
        colors={[colors.primary, '#1E40AF', colors.secondaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radius.xl, padding: spacing.xl, gap: spacing.lg }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={user?.full_name} uri={doctor?.profile_photo_url ?? user?.avatar_url} size={52} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,0.78)', fontFamily: typography.bodyRegular, fontSize: 13 }}>
              {format(new Date(), 'EEEE, MMMM d')}
            </Text>
            <Text style={{ color: colors.white, fontFamily: typography.headingBold, fontSize: 23, letterSpacing: -0.4, marginTop: 1 }}>
              Welcome, Dr. {firstName}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2 }}>
              {doctor?.specialization ?? 'Complete your practice profile'}
              {doctor?.hospital_name ? ` · ${doctor.hospital_name}` : ''}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          <QuickAction icon="calendar-outline" label={`${today.length} today`} onPress={() => router.push('/doctor/appointments' as never)} />
          <QuickAction icon="chatbubbles-outline" label={`${unreadQuery.data ?? 0} unread`} onPress={() => router.push('/doctor/messages' as never)} />
          <QuickAction icon="people-outline" label={`${patientsQuery.data?.length ?? 0} patients`} onPress={() => router.push('/doctor/patients' as never)} />
        </View>
      </LinearGradient>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <StatCard label="Pending requests" value={countsQuery.data?.pending ?? 0} icon="hourglass-outline" tone="warning" />
        <StatCard label="Confirmed visits" value={countsQuery.data?.confirmed ?? 0} icon="checkmark-circle-outline" tone="success" />
        <StatCard label="Completed" value={countsQuery.data?.completed ?? 0} icon="medkit-outline" tone="primary" />
        <StatCard label="Unread messages" value={unreadQuery.data ?? 0} icon="chatbubbles-outline" tone="secondary" />
      </View>

      {!doctor && !doctorQuery.isLoading ? (
        <Card style={{ backgroundColor: colors.warningSoft, borderColor: '#FDE68A' }}>
          <Text style={{ color: '#92400E', fontFamily: typography.headingSemiBold, fontSize: 14 }}>Practice profile not found</Text>
          <Text style={{ color: '#92400E', fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2 }}>
            Your doctor profile has not been created yet. Update your profile or contact an administrator.
          </Text>
          <View style={{ marginTop: spacing.md }}>
            <AppButton title="Open profile" variant="outline" size="sm" onPress={() => router.push('/doctor/profile' as never)} />
          </View>
        </Card>
      ) : null}

      <View>
        <SectionHeader
          title="Today's schedule"
          subtitle={today.length > 0 ? 'Your visits for today' : 'No visits scheduled for today'}
          actionLabel="All visits"
          onAction={() => router.push('/doctor/appointments' as never)}
        />
        {appointmentsQuery.isLoading ? (
          <Skeleton height={110} />
        ) : today.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            {today.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} role="doctor" />
            ))}
          </View>
        ) : (
          <Card>
            <EmptyState
              icon="calendar-clear-outline"
              title="A clear day"
              subtitle="New appointment requests will appear here once patients book."
            />
          </Card>
        )}
      </View>

      <View>
        <SectionHeader
          title="Upcoming requests"
          subtitle="Appointments waiting for your review"
          actionLabel="Manage"
          onAction={() => router.push('/doctor/appointments' as never)}
        />
        {upcoming.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            {upcoming.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} role="doctor" />
            ))}
          </View>
        ) : (
          <Card>
            <EmptyState icon="checkmark-done-outline" title="No upcoming visits" subtitle="Your upcoming appointments will show here." />
          </Card>
        )}
      </View>

      <View>
        <SectionHeader
          title="Recent messages"
          subtitle="Conversations with your patients"
          actionLabel="Inbox"
          onAction={() => router.push('/doctor/messages' as never)}
        />
        {(messagesQuery.data ?? []).length > 0 ? (
          <Card padded={false}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              {(messagesQuery.data ?? []).map((message, index) => (
                <View key={message.id}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
                    <Avatar name={message.sender?.full_name} uri={message.sender?.avatar_url} size={36} tone="secondary" />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                        {message.sender?.full_name ?? 'Patient'}
                      </Text>
                      <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                        {message.content}
                      </Text>
                    </View>
                    <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 10 }}>
                      {new Date(message.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </Text>
                  </View>
                  {index < (messagesQuery.data ?? []).length - 1 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
                </View>
              ))}
            </View>
          </Card>
        ) : (
          <Card>
            <EmptyState icon="chatbubbles-outline" title="No messages yet" subtitle="Patient conversations will appear here." />
          </Card>
        )}
      </View>

      <View>
        <SectionHeader title="Quick actions" subtitle="Manage your practice" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <AppButton title="Availability" variant="outline" icon="time-outline" onPress={() => router.push('/doctor/availability' as never)} />
          <AppButton title="Patients" variant="outline" icon="people-outline" onPress={() => router.push('/doctor/patients' as never)} />
          <AppButton title="Edit profile" variant="outline" icon="person-outline" onPress={() => router.push('/doctor/profile' as never)} />
        </View>
      </View>
    </Screen>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <AppButton
      title={label}
      variant="ghost"
      size="sm"
      icon={icon}
      onPress={onPress}
      textStyle={{ color: colors.white }}
      style={{ borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.12)' }}
    />
  );
}

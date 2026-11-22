import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { addDays, format, isSameDay } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { blockDate, getDoctorByUserId, listAvailability, unblockDate } from '@services/doctorService';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function DoctorAvailabilityScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const doctorQuery = useQuery({
    queryKey: ['doctor-self', user?.id],
    enabled: !!user?.id,
    queryFn: () => getDoctorByUserId(user!.id),
  });

  const doctor = doctorQuery.data;

  const availabilityQuery = useQuery({
    queryKey: ['doctor-availability', doctor?.id],
    enabled: !!doctor?.id,
    queryFn: () => {
      const from = new Date();
      const to = addDays(from, 120);
      return listAvailability(doctor!.id, from.toISOString(), to.toISOString());
    },
  });

  const blocked = useMemo(
    () => (availabilityQuery.data ?? []).filter((row: any) => row.is_available === false),
    [availabilityQuery.data]
  );

  const isSelectedBlocked = blocked.some((row: any) => isSameDay(new Date(row.starts_at), new Date(`${selectedDate}T00:00:00`)));

  const blockMutation = useMutation({
    mutationFn: async () => {
      if (!doctor) throw new Error('Doctor profile not found.');
      await blockDate(doctor.id, selectedDate);
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Date blocked', message: 'Patients cannot book this day.' });
      availabilityQuery.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not block date', message: error?.message ?? 'Try again.' }),
  });

  const unblockMutation = useMutation({
    mutationFn: async (dateIso: string) => {
      if (!doctor) throw new Error('Doctor profile not found.');
      await unblockDate(doctor.id, dateIso);
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Date unblocked', message: 'The day is open for bookings again.' });
      availabilityQuery.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not unblock date', message: error?.message ?? 'Try again.' }),
  });

  const days = Array.from({ length: 14 }, (_, index) => addDays(new Date(), index));

  const confirmBlock = () => {
    if (isSelectedBlocked) {
      unblockMutation.mutate(selectedDate);
      return;
    }
    Alert.alert('Block this date?', `${format(new Date(`${selectedDate}T00:00:00`), 'EEEE, MMMM d')} will not accept new bookings.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block date', style: 'destructive', onPress: () => blockMutation.mutate() },
    ]);
  };

  if (doctorQuery.isLoading) {
    return (
      <Screen>
        <Skeleton height={40} />
        <Skeleton height={120} />
      </Screen>
    );
  }

  if (!doctor) {
    return (
      <Screen>
        <ScreenHeader title="Availability" subtitle="Manage the days patients can book." />
        <Card>
          <EmptyState icon="time-outline" title="Doctor profile not found" subtitle="Finish onboarding with an administrator first." />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen refreshing={availabilityQuery.isRefetching} onRefresh={() => availabilityQuery.refetch()}>
      <ScreenHeader title="Availability" subtitle="Block dates for leave, conferences or personal time." />

      <Card>
        <Text style={sectionTitle}>Weekly schedule</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {(doctor.consultation_days ?? []).length > 0 ? (
            (doctor.consultation_days ?? []).map((day) => <Badge key={day} label={day} tone="info" />)
          ) : (
            <Text style={bodyText}>No consultation days configured.</Text>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.md }}>
          <Ionicons name="alarm-outline" size={15} color={colors.textMuted} />
          <Text style={bodyText}>{doctor.consultation_time ?? 'Not set'}</Text>
        </View>
        <View style={{ marginTop: spacing.md }}>
          <AppButton
            title="Edit weekly schedule"
            variant="outline"
            size="sm"
            icon="create-outline"
            onPress={() => router.push('/doctor/profile' as never)}
          />
        </View>
      </Card>

      <View>
        <Text style={sectionTitle}>Block a date</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {days.map((day) => {
            const iso = format(day, 'yyyy-MM-dd');
            const active = selectedDate === iso;
            const dayBlocked = blocked.some((row: any) => isSameDay(new Date(row.starts_at), day));
            return (
              <Pressable
                key={iso}
                onPress={() => setSelectedDate(iso)}
                style={({ pressed }) => ({
                  width: 64,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : dayBlocked ? '#FCA5A5' : colors.border,
                  backgroundColor: active ? colors.primarySoft : dayBlocked ? colors.dangerSoft : colors.surface,
                  paddingVertical: spacing.sm,
                  alignItems: 'center',
                  gap: 2,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Text style={{ color: active ? colors.primary : colors.textMuted, fontFamily: typography.bodyMedium, fontSize: 10, textTransform: 'uppercase' }}>
                  {format(day, 'EEE')}
                </Text>
                <Text style={{ color: active ? colors.primary : colors.textPrimary, fontFamily: typography.headingBold, fontSize: 18 }}>
                  {format(day, 'd')}
                </Text>
                <Text style={{ color: dayBlocked ? colors.danger : colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 9 }}>
                  {dayBlocked ? 'Blocked' : format(day, 'MMM')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
          <AppButton
            title={isSelectedBlocked ? 'Unblock selected date' : 'Block selected date'}
            variant={isSelectedBlocked ? 'outline' : 'danger'}
            size="sm"
            icon={isSelectedBlocked ? 'lock-open-outline' : 'lock-closed-outline'}
            onPress={confirmBlock}
            loading={blockMutation.isPending || unblockMutation.isPending}
          />
        </View>
      </View>

      <View>
        <Text style={sectionTitle}>Blocked dates</Text>
        {availabilityQuery.isLoading ? (
          <Skeleton height={80} />
        ) : blocked.length > 0 ? (
          <Card padded={false}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              {blocked.map((row: any, index: number) => {
                const iso = format(new Date(row.starts_at), 'yyyy-MM-dd');
                return (
                  <View key={row.id}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: radius.full,
                          backgroundColor: colors.dangerSoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="calendar-clear-outline" size={17} color={colors.danger} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                          {format(new Date(row.starts_at), 'EEEE, MMMM d, yyyy')}
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                          Bookings paused for this day
                        </Text>
                      </View>
                      <AppButton
                        title="Unblock"
                        variant="ghost"
                        size="sm"
                        onPress={() => unblockMutation.mutate(iso)}
                        loading={unblockMutation.isPending}
                      />
                    </View>
                    {index < blocked.length - 1 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
                  </View>
                );
              })}
            </View>
          </Card>
        ) : (
          <Card>
            <EmptyState icon="calendar-clear-outline" title="No blocked dates" subtitle="All consultation days are open for booking." />
          </Card>
        )}
      </View>

      <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 11, textAlign: 'center' }}>
        Existing appointments are not affected when you block a date.
      </Text>
    </Screen>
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

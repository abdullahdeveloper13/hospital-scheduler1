import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { addDays, format } from 'date-fns';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Chip } from '@components/ui/Chip';
import { Card } from '@components/ui/Card';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { AppButton } from '@components/ui/AppButton';
import { AppModal } from '@components/ui/AppModal';
import { useToast } from '@components/ui/Toast';
import { AppointmentCard } from '@components/cards/AppointmentCard';
import { useSessionStore } from '@store/useSessionStore';
import { cancelAppointment, getMyAppointments, rescheduleAppointment } from '@services/appointmentService';
import { getDoctorSlots } from '@services/doctorService';
import { getOrCreateChat } from '@services/chatService';
import { colors, spacing, typography } from '@constants/theme';
import type { Appointment } from '@app-types/domain';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'rejected', label: 'Rejected' },
];

export default function PatientAppointmentsScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['patient-appointments', user?.id],
    enabled: !!user?.id,
    queryFn: () => getMyAppointments(user!.id, 'patient'),
  });

  const slots = useQuery({
    queryKey: ['reschedule-slots', rescheduleTarget?.doctor_id, selectedDate],
    enabled: !!rescheduleTarget?.doctor_id && !!selectedDate,
    queryFn: () => getDoctorSlots(rescheduleTarget!.doctor_id, selectedDate),
  });

  const cancelMutation = useMutation({
    mutationFn: (appointmentId: string) => cancelAppointment(appointmentId),
    onSuccess: () => {
      showToast({ type: 'success', title: 'Appointment cancelled', message: 'The doctor has been notified.' });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not cancel', message: error?.message ?? 'Try again.' }),
  });

  const rescheduleMutation = useMutation({
    mutationFn: async () => {
      if (!rescheduleTarget || !selectedSlot) throw new Error('Choose a time slot first.');
      const slot = slots.data?.find((item) => item.starts_at === selectedSlot);
      if (!slot) throw new Error('That slot is no longer available.');
      await rescheduleAppointment(rescheduleTarget.id, slot.starts_at, slot.ends_at);
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Appointment moved', message: 'Your new time is confirmed as pending.' });
      setRescheduleTarget(null);
      setSelectedSlot(null);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not reschedule', message: error?.message ?? 'Try again.' }),
  });

  const filtered = useMemo(() => {
    const data = query.data ?? [];
    const sorted = [...data].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    return filter === 'all' ? sorted : sorted.filter((item) => item.status === filter);
  }, [query.data, filter]);

  const openChat = async (appointment: Appointment) => {
    if (!user) return;
    try {
      const chatId = await getOrCreateChat(user.id, appointment.doctor_id);
      router.push(`/patient/message/${chatId}` as never);
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not open chat', message: error?.message ?? 'Try again.' });
    }
  };

  const confirmCancel = (appointment: Appointment) => {
    Alert.alert('Cancel appointment?', 'The doctor will be notified and the slot will be released.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Cancel appointment', style: 'destructive', onPress: () => cancelMutation.mutate(appointment.id) },
    ]);
  };

  const openReschedule = (appointment: Appointment) => {
    setRescheduleTarget(appointment);
    setSelectedDate(format(addDays(new Date(), 1), 'yyyy-MM-dd'));
    setSelectedSlot(null);
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader title="My visits" subtitle="Track requests, confirmed visits and past appointments." />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {FILTERS.map((item) => (
          <Chip key={item.key} label={item.label} selected={filter === item.key} onPress={() => setFilter(item.key)} />
        ))}
      </View>

      {query.isLoading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={120} />
          <Skeleton height={120} />
        </View>
      ) : filtered.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          {filtered.map((appointment) => {
            const canManage = appointment.status === 'pending' || appointment.status === 'confirmed';
            return (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                role="patient"
                actions={
                  <>
                    {canManage ? (
                      <AppButton
                        title="Reschedule"
                        variant="outline"
                        size="sm"
                        onPress={() => openReschedule(appointment)}
                      />
                    ) : null}
                    {canManage ? (
                      <AppButton
                        title="Cancel"
                        variant="ghost"
                        size="sm"
                        onPress={() => confirmCancel(appointment)}
                        loading={cancelMutation.isPending}
                      />
                    ) : null}
                    {appointment.status === 'confirmed' || appointment.status === 'completed' ? (
                      <AppButton
                        title="Message doctor"
                        variant="subtle"
                        size="sm"
                        icon="chatbubble-ellipses-outline"
                        onPress={() => openChat(appointment)}
                      />
                    ) : null}
                    {appointment.status === 'completed' || appointment.status === 'cancelled' || appointment.status === 'rejected' ? (
                      <AppButton
                        title="Book again"
                        variant="outline"
                        size="sm"
                        onPress={() => router.push(`/patient/doctor/${appointment.doctor_id}` as never)}
                      />
                    ) : null}
                  </>
                }
              />
            );
          })}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="calendar-outline"
            title="No visits in this view"
            subtitle="Book a consultation or change the filter to see other appointments."
            actionLabel="Find a doctor"
            onAction={() => router.push('/patient/doctors' as never)}
          />
        </Card>
      )}

      <AppModal
        visible={!!rescheduleTarget}
        title="Reschedule visit"
        subtitle={rescheduleTarget ? `Current time: ${format(new Date(rescheduleTarget.starts_at), 'EEE, MMM d · h:mm a')}` : undefined}
        onClose={() => setRescheduleTarget(null)}
        footer={
          <AppButton
            title="Confirm new time"
            onPress={() => rescheduleMutation.mutate()}
            loading={rescheduleMutation.isPending}
            disabled={!selectedSlot}
            fullWidth
          />
        }
      >
        <Text style={label}>Choose a date</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {Array.from({ length: 14 }).map((_, index) => {
            const date = addDays(new Date(), index + 1);
            const value = format(date, 'yyyy-MM-dd');
            return (
              <Chip
                key={value}
                label={format(date, 'EEE d')}
                selected={selectedDate === value}
                onPress={() => {
                  setSelectedDate(value);
                  setSelectedSlot(null);
                }}
              />
            );
          })}
        </View>

        <Text style={[label, { marginTop: spacing.md }]}>Available times</Text>
        {slots.isLoading ? (
          <Text style={muted}>Loading available times…</Text>
        ) : (slots.data ?? []).filter((slot) => slot.available).length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {(slots.data ?? [])
              .filter((slot) => slot.available)
              .map((slot) => (
                <Chip
                  key={slot.starts_at}
                  label={slot.label}
                  selected={selectedSlot === slot.starts_at}
                  onPress={() => setSelectedSlot(slot.starts_at)}
                />
              ))}
          </View>
        ) : (
          <Text style={muted}>No open slots on this day. Try another date.</Text>
        )}
      </AppModal>
    </Screen>
  );
}

const label = { color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13, marginBottom: spacing.sm } as const;
const muted = { color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13 } as const;

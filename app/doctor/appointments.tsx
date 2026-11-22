import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Chip } from '@components/ui/Chip';
import { Card } from '@components/ui/Card';
import { AppButton } from '@components/ui/AppButton';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { AppointmentCard } from '@components/cards/AppointmentCard';
import { useSessionStore } from '@store/useSessionStore';
import { getMyAppointments, setAppointmentStatus } from '@services/appointmentService';
import { getOrCreateChat } from '@services/chatService';
import { getDoctorByUserId } from '@services/doctorService';
import type { Appointment, AppointmentStatus } from '@app-types/domain';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'rejected', label: 'Rejected' },
];

export default function DoctorAppointmentsScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');

  const doctorQuery = useQuery({
    queryKey: ['doctor-self', user?.id],
    enabled: !!user?.id,
    queryFn: () => getDoctorByUserId(user!.id),
  });

  const query = useQuery({
    queryKey: ['doctor-appointments', user?.id],
    enabled: !!user?.id,
    queryFn: () => getMyAppointments(user!.id, 'doctor'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) => setAppointmentStatus(id, status),
    onSuccess: () => {
      showToast({ type: 'success', title: 'Appointment updated', message: 'The patient has been notified.' });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not update', message: error?.message ?? 'Try again.' }),
  });

  const filtered = useMemo(() => {
    const data = query.data ?? [];
    const sorted = [...data].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    return filter === 'all' ? sorted : sorted.filter((item) => item.status === filter);
  }, [query.data, filter]);

  const openChat = async (appointment: Appointment) => {
    try {
      const chatId = await getOrCreateChat(appointment.patient_id, appointment.doctor_id);
      router.push(`/doctor/message/${chatId}` as never);
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not open chat', message: error?.message ?? 'Try again.' });
    }
  };

  const updateStatus = (appointment: Appointment, status: AppointmentStatus, confirm?: string) => {
    if (confirm) {
      Alert.alert('Update appointment?', confirm, [
        { text: 'Keep current', style: 'cancel' },
        { text: 'Confirm', style: status === 'rejected' ? 'destructive' : 'default', onPress: () => statusMutation.mutate({ id: appointment.id, status }) },
      ]);
      return;
    }
    statusMutation.mutate({ id: appointment.id, status });
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Appointments"
        subtitle={doctorQuery.data ? `${doctorQuery.data.specialization} · ${doctorQuery.data.hospital_name ?? 'Practice'}` : 'Review and manage patient requests.'}
      />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {FILTERS.map((item) => (
          <Chip key={item.key} label={item.label} selected={filter === item.key} onPress={() => setFilter(item.key)} />
        ))}
      </View>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={120} />
          <Skeleton height={120} />
        </View>
      ) : filtered.length > 0 ? (
        <View style={{ gap: 8 }}>
          {filtered.map((appointment) => (
            <AppointmentCard
              key={appointment.id}
              appointment={appointment}
              role="doctor"
              actions={
                <>
                  {appointment.status === 'pending' ? (
                    <>
                      <AppButton
                        title="Confirm"
                        size="sm"
                        icon="checkmark"
                        onPress={() => updateStatus(appointment, 'confirmed')}
                        loading={statusMutation.isPending}
                      />
                      <AppButton
                        title="Reject"
                        variant="ghost"
                        size="sm"
                        onPress={() => updateStatus(appointment, 'rejected', 'The patient will be notified that this request was declined.')}
                      />
                    </>
                  ) : null}
                  {appointment.status === 'confirmed' ? (
                    <>
                      <AppButton
                        title="Mark completed"
                        size="sm"
                        icon="checkmark-done"
                        onPress={() => updateStatus(appointment, 'completed')}
                        loading={statusMutation.isPending}
                      />
                      <AppButton
                        title="Cancel"
                        variant="ghost"
                        size="sm"
                        onPress={() => updateStatus(appointment, 'cancelled', 'The patient will be notified that this visit was cancelled.')}
                      />
                    </>
                  ) : null}
                  <AppButton
                    title="Message"
                    variant="outline"
                    size="sm"
                    icon="chatbubble-ellipses-outline"
                    onPress={() => openChat(appointment)}
                  />
                </>
              }
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="calendar-outline"
            title="No appointments in this view"
            subtitle="New patient requests will appear here. Try another filter."
          />
        </Card>
      )}
    </Screen>
  );
}

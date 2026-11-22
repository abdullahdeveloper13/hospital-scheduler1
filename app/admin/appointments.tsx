import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Chip } from '@components/ui/Chip';
import { Card } from '@components/ui/Card';
import { AppButton } from '@components/ui/AppButton';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { StatCard } from '@components/ui/StatCard';
import { useToast } from '@components/ui/Toast';
import { AppointmentCard } from '@components/cards/AppointmentCard';
import { useSessionStore } from '@store/useSessionStore';
import { getAppointmentCounts, getMyAppointments, setAppointmentStatus } from '@services/appointmentService';
import { colors, spacing, typography } from '@constants/theme';
import type { Appointment, AppointmentStatus } from '@app-types/domain';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'rejected', label: 'Rejected' },
];

export default function AdminAppointmentsScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: ['admin-appointments', user?.id],
    enabled: !!user?.id,
    queryFn: () => getMyAppointments(user!.id, 'admin'),
  });

  const countsQuery = useQuery({
    queryKey: ['admin-appointment-counts', user?.id],
    enabled: !!user?.id,
    queryFn: () => getAppointmentCounts(user!.id, 'admin'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) => setAppointmentStatus(id, status),
    onSuccess: () => {
      showToast({ type: 'success', title: 'Appointment updated', message: 'The patient and doctor were notified.' });
      query.refetch();
      countsQuery.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not update', message: error?.message ?? 'Try again.' }),
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    let data = query.data ?? [];
    if (filter !== 'all') data = data.filter((appointment) => appointment.status === filter);
    if (!term) return data;
    return data.filter(
      (appointment) =>
        (appointment.patient?.full_name ?? '').toLowerCase().includes(term) ||
        (appointment.doctor?.doctor_name ?? '').toLowerCase().includes(term) ||
        (appointment.doctor?.specialization ?? '').toLowerCase().includes(term)
    );
  }, [query.data, filter, search]);

  const update = (appointment: Appointment, status: AppointmentStatus, message: string) => {
    Alert.alert('Update appointment?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: status === 'rejected' || status === 'cancelled' ? 'destructive' : 'default', onPress: () => statusMutation.mutate({ id: appointment.id, status }) },
    ]);
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader title="Appointments" subtitle="Oversee every appointment across the platform." />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <StatCard label="Pending" value={countsQuery.data?.pending ?? 0} icon="hourglass-outline" tone="warning" />
        <StatCard label="Confirmed" value={countsQuery.data?.confirmed ?? 0} icon="checkmark-circle-outline" tone="success" />
        <StatCard label="Completed" value={countsQuery.data?.completed ?? 0} icon="medkit-outline" tone="primary" />
        <StatCard label="Cancelled" value={countsQuery.data?.cancelled ?? 0} icon="close-circle-outline" tone="danger" />
      </View>

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search by patient or doctor" />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {FILTERS.map((item) => (
          <Chip key={item.key} label={item.label} selected={filter === item.key} onPress={() => setFilter(item.key)} />
        ))}
      </View>

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading appointments…' : `${filtered.length} appointment${filtered.length === 1 ? '' : 's'}`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={130} />
          <Skeleton height={130} />
        </View>
      ) : filtered.length > 0 ? (
        <View style={{ gap: 8 }}>
          {filtered.map((appointment) => (
            <AppointmentCard
              key={appointment.id}
              appointment={appointment}
              role="admin"
              actions={
                <>
                  {appointment.status === 'pending' ? (
                    <>
                      <AppButton
                        title="Confirm"
                        size="sm"
                        icon="checkmark"
                        onPress={() => update(appointment, 'confirmed', 'The doctor and patient will be notified that this visit is confirmed.')}
                        loading={statusMutation.isPending}
                      />
                      <AppButton
                        title="Reject"
                        variant="ghost"
                        size="sm"
                        onPress={() => update(appointment, 'rejected', 'The patient will be notified that this request was declined.')}
                      />
                    </>
                  ) : null}
                  {appointment.status === 'confirmed' ? (
                    <>
                      <AppButton
                        title="Complete"
                        size="sm"
                        icon="checkmark-done"
                        onPress={() => update(appointment, 'completed', 'Mark this visit as completed.')}
                        loading={statusMutation.isPending}
                      />
                      <AppButton
                        title="Cancel"
                        variant="ghost"
                        size="sm"
                        onPress={() => update(appointment, 'cancelled', 'The patient and doctor will be notified that this visit was cancelled.')}
                      />
                    </>
                  ) : null}
                </>
              }
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState icon="calendar-outline" title="No appointments found" subtitle="Try another filter or search term." />
        </Card>
      )}
    </Screen>
  );
}

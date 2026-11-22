import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { getDoctorByUserId, listDoctorPatients } from '@services/doctorService';
import { getOrCreateChat } from '@services/chatService';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function DoctorPatientsScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const [search, setSearch] = useState('');

  const doctorQuery = useQuery({
    queryKey: ['doctor-self', user?.id],
    enabled: !!user?.id,
    queryFn: () => getDoctorByUserId(user!.id),
  });

  const query = useQuery({
    queryKey: ['doctor-patients', user?.id],
    enabled: !!user?.id,
    queryFn: () => listDoctorPatients(user!.id),
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const data = query.data ?? [];
    if (!term) return data;
    return data.filter((row) => row.patient.full_name.toLowerCase().includes(term));
  }, [query.data, search]);

  const openChat = async (patientId: string) => {
    if (!doctorQuery.data) return;
    try {
      const chatId = await getOrCreateChat(patientId, doctorQuery.data.id);
      router.push(`/doctor/message/${chatId}` as never);
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not open chat', message: error?.message ?? 'Try again.' });
    }
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader title="Patients" subtitle="People who have booked with you." />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search patients by name" />

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading patients…' : `${filtered.length} patient${filtered.length === 1 ? '' : 's'}`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={78} />
          <Skeleton height={78} />
        </View>
      ) : filtered.length > 0 ? (
        <Card padded={false}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            {filtered.map((row, index) => (
              <View key={row.patient.id}>
                <Pressable
                  onPress={() => openChat(row.patient.id)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    paddingVertical: spacing.md,
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Avatar name={row.patient.full_name} uri={row.patient.avatar_url} size={44} tone="secondary" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 14 }}>
                      {row.patient.full_name}
                    </Text>
                    <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2 }}>
                      {row.appointmentCount} visit{row.appointmentCount === 1 ? '' : 's'}
                      {row.lastAppointment ? ` · last ${format(new Date(row.lastAppointment.starts_at), 'MMM d, yyyy')}` : ''}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: radius.full,
                        backgroundColor: colors.primarySoft,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.primary} />
                    </View>
                  </View>
                </Pressable>
                {index < filtered.length - 1 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon="people-outline"
            title="No patients yet"
            subtitle="Patients appear here after they book an appointment with you."
          />
        </Card>
      )}
    </Screen>
  );
}

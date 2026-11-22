import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Chip } from '@components/ui/Chip';
import { Card } from '@components/ui/Card';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { DoctorCard } from '@components/cards/DoctorCard';
import { listDoctors } from '@services/doctorService';
import { SPECIALIZATIONS } from '@constants/index';
import { colors, spacing, typography } from '@constants/theme';

export default function PatientDoctorsScreen() {
  const params = useLocalSearchParams<{ search?: string; specialization?: string; hospitalId?: string }>();
  const [search, setSearch] = useState(params.search ?? '');
  const [specialization, setSpecialization] = useState(params.specialization ?? '');

  useEffect(() => {
    if (params.search !== undefined) setSearch(params.search);
    if (params.specialization !== undefined) setSpecialization(params.specialization);
  }, [params.search, params.specialization]);

  const query = useQuery({
    queryKey: ['patient-doctors', search, specialization, params.hospitalId],
    queryFn: () =>
      listDoctors({
        search: search.trim() || undefined,
        specialization: specialization || undefined,
        hospitalId: params.hospitalId,
      }),
  });

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Find a doctor"
        subtitle="Compare specialists, schedules and consultation fees."
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search by name, specialty or department" />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Chip label="All specialties" selected={!specialization} onPress={() => setSpecialization('')} />
        {SPECIALIZATIONS.map((item) => (
          <Chip
            key={item}
            label={item}
            selected={specialization === item}
            onPress={() => setSpecialization(specialization === item ? '' : item)}
          />
        ))}
      </View>

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading
          ? 'Loading doctors…'
          : `${query.data?.length ?? 0} doctor${(query.data?.length ?? 0) === 1 ? '' : 's'} available`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={124} />
          <Skeleton height={124} />
          <Skeleton height={124} />
        </View>
      ) : query.data && query.data.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          {query.data.map((doctor) => (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              onPress={() => router.push(`/patient/doctor/${doctor.id}` as never)}
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="search-outline"
            title="No doctors match your search"
            subtitle="Try another specialty or clear the search to see everyone available."
            actionLabel="Clear filters"
            onAction={() => {
              setSearch('');
              setSpecialization('');
            }}
          />
        </Card>
      )}
    </Screen>
  );
}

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
import { HospitalCard } from '@components/cards/HospitalCard';
import { listHospitalCities, listHospitals } from '@services/hospitalService';
import { colors, spacing, typography } from '@constants/theme';

export default function PatientHospitalsScreen() {
  const params = useLocalSearchParams<{ search?: string }>();
  const [search, setSearch] = useState(params.search ?? '');
  const [city, setCity] = useState('');

  useEffect(() => {
    if (params.search !== undefined) setSearch(params.search);
  }, [params.search]);

  const cities = useQuery({ queryKey: ['hospital-cities'], queryFn: listHospitalCities });

  const query = useQuery({
    queryKey: ['patient-hospitals', search, city],
    queryFn: () => listHospitals({ search: search.trim() || undefined, city: city || undefined }),
  });

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader title="Hospitals" subtitle="Explore hospitals, specialties and the doctors who practice there." />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search by hospital, city or address" />

      {(cities.data ?? []).length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <Chip label="All cities" selected={!city} onPress={() => setCity('')} />
          {(cities.data ?? []).map((item) => (
            <Chip key={item} label={item} selected={city === item} onPress={() => setCity(city === item ? '' : item)} />
          ))}
        </View>
      ) : null}

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading hospitals…' : `${query.data?.length ?? 0} hospital${(query.data?.length ?? 0) === 1 ? '' : 's'} listed`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={140} />
          <Skeleton height={140} />
        </View>
      ) : query.data && query.data.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          {query.data.map((hospital) => (
            <HospitalCard
              key={hospital.id}
              hospital={hospital}
              onPress={() => router.push(`/patient/hospital/${hospital.id}` as never)}
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="business-outline"
            title="No hospitals found"
            subtitle="Try a different city or search term."
            actionLabel="Clear filters"
            onAction={() => {
              setSearch('');
              setCity('');
            }}
          />
        </Card>
      )}
    </Screen>
  );
}

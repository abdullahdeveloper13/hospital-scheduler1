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
import { DiseaseCard } from '@components/cards/DiseaseCard';
import { listDiseaseCategories, listDiseases } from '@services/diseaseService';
import { colors, spacing, typography } from '@constants/theme';

export default function PatientDiseasesScreen() {
  const params = useLocalSearchParams<{ search?: string; category?: string }>();
  const [search, setSearch] = useState(params.search ?? '');
  const [category, setCategory] = useState(params.category ?? '');

  useEffect(() => {
    if (params.search !== undefined) setSearch(params.search);
    if (params.category !== undefined) setCategory(params.category);
  }, [params.search, params.category]);

  const categories = useQuery({ queryKey: ['disease-categories'], queryFn: listDiseaseCategories });

  const query = useQuery({
    queryKey: ['patient-diseases', search, category],
    queryFn: () => listDiseases({ search: search.trim() || undefined, category: category || undefined }),
  });

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Health library"
        subtitle="Plain-language information about common conditions, symptoms and prevention."
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search a condition or symptom" />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Chip label="All categories" selected={!category} onPress={() => setCategory('')} />
        {(categories.data ?? []).map((item) => (
          <Chip
            key={item.id}
            label={item.name}
            selected={category === item.name}
            onPress={() => setCategory(category === item.name ? '' : item.name)}
          />
        ))}
      </View>

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading conditions…' : `${query.data?.length ?? 0} condition${(query.data?.length ?? 0) === 1 ? '' : 's'} found`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: spacing.sm }}>
          <Skeleton height={110} />
          <Skeleton height={110} />
          <Skeleton height={110} />
        </View>
      ) : query.data && query.data.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          {query.data.map((disease) => (
            <DiseaseCard
              key={disease.id}
              disease={disease}
              onPress={() => router.push(`/patient/disease/${disease.id}` as never)}
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="pulse-outline"
            title="No conditions found"
            subtitle="Try a broader search term or a different category."
            actionLabel="Clear filters"
            onAction={() => {
              setSearch('');
              setCategory('');
            }}
          />
        </Card>
      )}

      <Card style={{ backgroundColor: colors.warningSoft, borderColor: '#FDE68A' }}>
        <Text style={{ color: '#92400E', fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18 }}>
          This library is for education only. It does not replace an assessment by a qualified clinician. If symptoms are
          severe or worsening, seek medical care promptly.
        </Text>
      </Card>
    </Screen>
  );
}

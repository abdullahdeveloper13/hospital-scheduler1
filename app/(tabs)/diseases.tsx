import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { getDiseases } from '@services/healthcareService';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function DiseasesTab() {
  const data = useQuery({ queryKey: ['diseases'], queryFn: getDiseases });
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const categories = data.data?.categories ?? [];
  const diseases = (data.data?.diseases ?? []).filter((disease) => !categoryId || disease.category_id === categoryId);

  return (
    <DashboardLayout title="Diseases">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg }}>
        <Chip label="All" active={!categoryId} onPress={() => setCategoryId(null)} />
        {categories.map((category) => (
          <Chip key={category.id} label={category.name} active={category.id === categoryId} onPress={() => setCategoryId(category.id)} />
        ))}
      </View>
      <View style={{ gap: spacing.md }}>
        {diseases.map((disease) => (
          <View key={disease.id} style={{ backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 18 }}>{disease.name}</Text>
            <Text style={{ marginTop: spacing.sm, color: colors.textSecondary }}>{disease.description}</Text>
            <Text style={{ marginTop: spacing.sm, color: colors.textPrimary, fontFamily: typography.bodyMedium }}>Symptoms</Text>
            <Text style={{ color: colors.textSecondary }}>{disease.symptoms.join(', ')}</Text>
            <Text style={{ marginTop: spacing.sm, color: colors.primary }}>
              Recommended doctors: {disease.recommended_specialization ?? 'General physician'}
            </Text>
          </View>
        ))}
      </View>
    </DashboardLayout>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ backgroundColor: active ? colors.primary : '#E2E8F0', borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}>
      <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontFamily: typography.bodyMedium }}>{label}</Text>
    </Pressable>
  );
}

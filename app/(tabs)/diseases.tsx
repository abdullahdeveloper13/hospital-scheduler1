import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { AppInput } from '@components/ui/AppInput';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { getDiseases } from '@services/healthcareService';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { Disease, DoctorProfile } from '@app-types/domain';

export default function DiseasesTab() {
  const data = useQuery({ queryKey: ['diseases'], queryFn: getDiseases });
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const diseases = data.data?.diseases ?? [];
  const doctors = data.data?.doctors ?? [];

  const categories = useMemo(
    () => Array.from(new Set(diseases.map((disease) => disease.category).filter(Boolean))),
    [diseases]
  );

  const visibleDiseases = useMemo(() => {
    return diseases.filter((disease) => {
      const matchesCategory = !categoryId || disease.category === categoryId;
      const haystack = [
        disease.category,
        disease.disease_name,
        disease.symptoms,
        disease.causes,
        disease.treatments,
        disease.prevention,
        disease.body_system,
        disease.severity,
        disease.icd10_code,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch = !search.trim() || haystack.includes(search.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [categoryId, diseases, search]);

  const totalDiseases = diseases.length;
  const totalCategories = categories.length;
  const highSeverityCount = diseases.filter((disease) => normalizeSeverity(disease.severity) === 'high').length;
  const totalDoctors = doctors.length;

  return (
    <DashboardLayout title="Diseases">
      <View style={{ gap: spacing.lg }}>
        <View
          style={{
            borderRadius: 24,
            padding: spacing.xl,
            backgroundColor: colors.darkBackground,
            overflow: 'hidden',
          }}
        >
          <Text style={{ color: '#E2E8F0', fontFamily: typography.bodyMedium, letterSpacing: 0.6, textTransform: 'uppercase' }}>
            Clinical library
          </Text>
          <Text style={{ marginTop: spacing.sm, color: '#FFFFFF', fontFamily: typography.headingSemiBold, fontSize: 30, lineHeight: 36 }}>
            Explore seeded disease knowledge with symptoms, causes, and care guidance.
          </Text>
          <Text style={{ marginTop: spacing.sm, color: '#CBD5E1', fontFamily: typography.bodyRegular, fontSize: 15, lineHeight: 22 }}>
            Search by disease name, category, body system, ICD-10 code, or treatment hints to quickly route patients to the right care.
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg }}>
            <StatPill label="Diseases" value={totalDiseases} />
            <StatPill label="Categories" value={totalCategories} />
            <StatPill label="High severity" value={highSeverityCount} tone="danger" />
            <StatPill label="Doctors matched" value={totalDoctors} tone="success" />
          </View>
        </View>

        <AppInput label="Search diseases" value={search} onChangeText={setSearch} />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xs }}>
          <FilterChip label="All" active={!categoryId} onPress={() => setCategoryId(null)} />
          {categories.map((category) => (
            <FilterChip key={category} label={category} active={category === categoryId} onPress={() => setCategoryId(category)} />
          ))}
        </ScrollView>

        {data.isLoading ? (
          <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
            <ActivityIndicator color={colors.primary} />
            <Text style={{ marginTop: spacing.sm, color: colors.textSecondary }}>Loading disease library...</Text>
          </View>
        ) : null}

        {data.isError ? (
          <View style={{ backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg }}>
            <Text style={{ color: '#991B1B', fontFamily: typography.bodyMedium }}>Could not load diseases.</Text>
            <Text style={{ color: '#B91C1C', marginTop: spacing.xs }}>{(data.error as Error)?.message ?? 'Please try again.'}</Text>
          </View>
        ) : null}

        {!data.isLoading && !data.isError && diseases.length === 0 ? (
          <EmptyState hasFilters={false} />
        ) : null}

        {!data.isLoading && !data.isError && diseases.length > 0 && visibleDiseases.length === 0 ? (
          <EmptyState hasFilters={!!categoryId || !!search.trim()} />
        ) : null}

        <View style={{ gap: spacing.md }}>
          {groupDiseases(visibleDiseases).map(([category, categoryDiseases]) => (
            <View key={category} style={{ gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 22 }}>{category}</Text>
                <Pressable onPress={() => setCategoryId(category)} hitSlop={8}>
                  <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium }}>Filter</Text>
                </Pressable>
              </View>

              <View style={{ gap: spacing.md }}>
                {categoryDiseases.map((disease) => {
                  const targetSpecialization = getRecommendedSpecialization(category, disease);
                  const recommendedDoctors = doctors.filter((doctor) => matchesSpecialization(doctor, targetSpecialization));

                  return (
                    <View
                      key={disease.id}
                      style={{
                        backgroundColor: colors.card,
                        borderRadius: 22,
                        padding: spacing.lg,
                        borderWidth: 1,
                        borderColor: '#E2E8F0',
                        shadowColor: '#0F172A',
                        shadowOpacity: 0.04,
                        shadowRadius: 16,
                        shadowOffset: { width: 0, height: 8 },
                        elevation: 1,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 20 }}>
                            {getDiseaseTitle(disease)}
                          </Text>
                          <Text style={{ marginTop: 4, color: colors.textSecondary, fontFamily: typography.bodyRegular }}>
                            {disease.category || 'General'}
                            {disease.body_system ? ` • ${disease.body_system}` : ''}
                          </Text>
                        </View>
                        <SeverityBadge severity={disease.severity} />
                      </View>

                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md }}>
                        {disease.icd10_code ? <MetaChip label={`ICD-10 ${disease.icd10_code}`} /> : null}
                        {disease.body_system ? <MetaChip label={disease.body_system} /> : null}
                        <MetaChip label={targetSpecialization || 'General Physician'} tone="primary" />
                      </View>

                      <Section label="Symptoms" value={disease.symptoms} />
                      <Section label="Causes" value={disease.causes} />
                      <Section label="Risk factors" value={disease.risk_factors} />
                      <Section label="Prevention" value={disease.prevention} />
                      <Section label="Treatment" value={disease.treatments} />

                      <View style={{ marginTop: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: '#F8FAFC' }}>
                        <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium }}>Recommended care path</Text>
                        <Text style={{ marginTop: 4, color: colors.textSecondary }}>
                          {targetSpecialization ? `Start with ${targetSpecialization}.` : 'Start with a General Physician.'}
                        </Text>
                        <Text style={{ marginTop: 4, color: colors.textSecondary }}>
                          {recommendedDoctors.length > 0
                            ? `${recommendedDoctors.length} matched doctor${recommendedDoctors.length > 1 ? 's' : ''} available.`
                            : 'No direct specialty match yet. Consider expanding provider coverage.'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      </View>
    </DashboardLayout>
  );
}

function StatPill({ label, value, tone = 'default' }: { label: string; value: number; tone?: 'default' | 'success' | 'danger' }) {
  const backgroundColor = tone === 'success' ? '#ECFDF5' : tone === 'danger' ? '#FEF2F2' : '#E0F2FE';
  const color = tone === 'success' ? '#047857' : tone === 'danger' ? '#B91C1C' : '#075985';

  return (
    <View style={{ backgroundColor, borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}>
      <Text style={{ color, fontFamily: typography.bodyMedium }}>
        {label}: {value}
      </Text>
    </View>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: active ? colors.primary : '#E2E8F0',
        borderRadius: 999,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
      }}
    >
      <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontFamily: typography.bodyMedium }}>{label}</Text>
    </Pressable>
  );
}

function SeverityBadge({ severity }: { severity?: string | null }) {
  const normalized = normalizeSeverity(severity);
  const style =
    normalized === 'high'
      ? { backgroundColor: '#FEF2F2', color: '#B91C1C', label: 'High' }
      : normalized === 'medium'
        ? { backgroundColor: '#FFFBEB', color: '#B45309', label: 'Medium' }
        : { backgroundColor: '#ECFDF5', color: '#047857', label: 'Low' };

  return (
    <View style={{ backgroundColor: style.backgroundColor, borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, alignSelf: 'flex-start' }}>
      <Text style={{ color: style.color, fontFamily: typography.bodyMedium }}>{style.label}</Text>
    </View>
  );
}

function MetaChip({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'primary' }) {
  return (
    <View style={{ backgroundColor: tone === 'primary' ? '#EFF6FF' : '#F1F5F9', borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
      <Text style={{ color: tone === 'primary' ? colors.primary : colors.textSecondary, fontFamily: typography.bodyMedium }}>{label}</Text>
    </View>
  );
}

function Section({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;

  return (
    <View style={{ marginTop: spacing.md }}>
      <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium }}>{label}</Text>
      <Text style={{ marginTop: spacing.xs, color: colors.textSecondary, lineHeight: 20 }}>{value}</Text>
    </View>
  );
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <View style={{ padding: spacing.xl, borderRadius: 22, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }}>
      <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 18 }}>
        {hasFilters ? 'No diseases match your filters.' : 'No diseases available yet.'}
      </Text>
      <Text style={{ marginTop: spacing.sm, color: colors.textSecondary, lineHeight: 20 }}>
        {hasFilters
          ? 'Try clearing the category filter or using a broader search term.'
          : 'Seed the diseases table with clinical records to populate this page.'}
      </Text>
    </View>
  );
}

function groupDiseases(diseases: Disease[]) {
  const grouped = new Map<string, Disease[]>();

  diseases.forEach((disease) => {
    const key = disease.category?.trim() || 'Uncategorized';
    const existing = grouped.get(key) ?? [];
    grouped.set(key, [...existing, disease]);
  });

  return Array.from(grouped.entries());
}

function normalizeSeverity(severity?: string | null) {
  const value = severity?.trim().toLowerCase();
  if (!value) return 'low';
  if (value.includes('high') || value.includes('severe')) return 'high';
  if (value.includes('moderate') || value.includes('medium')) return 'medium';
  return 'low';
}

function getRecommendedSpecialization(category: string, disease: Disease) {
  const mappings: Record<string, string> = {
    'skin diseases': 'Dermatology',
    'heart diseases': 'Cardiology',
    'dental diseases': 'Dentistry',
    'mental health': 'Psychiatry',
    diabetes: 'Endocrinology',
  };

  return mappings[category.trim().toLowerCase()] ?? inferSpecialization(getDiseaseTitle(disease), disease.body_system ?? '');
}

function inferSpecialization(name: string, bodySystem: string) {
  const normalized = `${name} ${bodySystem}`.toLowerCase();
  if (normalized.includes('skin') || normalized.includes('acne') || normalized.includes('eczema')) return 'Dermatology';
  if (normalized.includes('heart') || normalized.includes('hypertension') || normalized.includes('angina')) return 'Cardiology';
  if (normalized.includes('dental') || normalized.includes('gum') || normalized.includes('tooth')) return 'Dentistry';
  if (normalized.includes('child') || normalized.includes('pediatric')) return 'Pediatrics';
  if (normalized.includes('stomach') || normalized.includes('digestive')) return 'Gastroenterology';
  return 'General Physician';
}

function getDiseaseTitle(disease: Disease) {
  return disease.disease_name ?? 'Unnamed disease';
}

function matchesSpecialization(doctor: DoctorProfile, target: string) {
  const doctorSpec = doctor.specialization.trim().toLowerCase();
  const value = target.trim().toLowerCase();
  return doctorSpec === value || doctorSpec.includes(value) || value.includes(doctorSpec);
}

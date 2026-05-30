import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { getDiseases } from '@services/healthcareService';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { Disease, DoctorProfile } from '@app-types/domain';

export default function DiseasesTab() {
  const data = useQuery({ queryKey: ['diseases'], queryFn: getDiseases });
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const diseases = data.data?.diseases ?? [];
  const doctors = data.data?.doctors ?? [];
  const categories = useMemo(() => Array.from(new Set(diseases.map((disease) => disease.category))), [diseases]);
  const visibleDiseases = categoryId ? diseases.filter((disease) => disease.category === categoryId) : diseases;

  return (
    <DashboardLayout title="Diseases">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg }}>
        <Chip label="All" active={!categoryId} onPress={() => setCategoryId(null)} />
        {categories.map((category) => (
          <Chip key={category} label={category} active={category === categoryId} onPress={() => setCategoryId(category)} />
        ))}
      </View>

      {categories.length === 0 ? (
        <Text style={{ color: colors.textSecondary }}>
          No diseases found. Make sure the `diseases` table is seeded in this database.
        </Text>
      ) : null}

      {categories.map((category) => {
        if (categoryId && category !== categoryId) {
          return null;
        }

        const categoryDiseases = visibleDiseases.filter((disease) => disease.category === category);

        return (
          <View key={category} style={{ marginBottom: spacing.xl }}>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 22 }}>{category}</Text>
            <View style={{ gap: spacing.md, marginTop: spacing.md }}>
              {categoryDiseases.map((disease) => {
                const targetSpecialization = getRecommendedSpecialization(category, disease);
                const recommendedDoctors = doctors.filter((doctor) => matchesSpecialization(doctor, targetSpecialization));

                return (
                  <View
                    key={disease.id}
                    style={{ backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: '#E2E8F0' }}
                  >
                    <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 18 }}>
                      {disease.disease_name}
                    </Text>
                    <Text style={{ marginTop: spacing.sm, color: colors.textSecondary }}>
                      {targetSpecialization ? `Recommended specialization: ${targetSpecialization}` : 'Recommended specialization not set.'}
                    </Text>

                    <Text style={{ marginTop: spacing.md, color: colors.textPrimary, fontFamily: typography.bodyMedium }}>Symptoms</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
                      {splitSymptoms(disease.symptoms).map((symptom) => (
                        <View key={symptom} style={{ backgroundColor: '#EFF6FF', borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
                          <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium }}>{symptom}</Text>
                        </View>
                      ))}
                    </View>

                    <Text style={{ marginTop: spacing.md, color: colors.textPrimary, fontFamily: typography.bodyMedium }}>Recommended doctors</Text>
                    {recommendedDoctors.length === 0 ? (
                      <Text style={{ marginTop: spacing.xs, color: colors.textSecondary }}>
                        No doctors matched for {targetSpecialization || category}.
                      </Text>
                    ) : (
                      <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
                        {recommendedDoctors.map((doctor) => (
                          <View key={doctor.id} style={{ backgroundColor: '#F8FAFC', borderRadius: radius.sm, padding: spacing.md }}>
                            <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium }}>{doctor.doctor_name ?? 'Doctor'}</Text>
                            <Text style={{ color: colors.textSecondary, marginTop: 2 }}>
                              {doctor.specialization} | {doctor.hospital_name ?? 'Hospital not set'}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
              {categoryDiseases.length === 0 ? <Text style={{ color: colors.textSecondary }}>No diseases found in this category.</Text> : null}
            </View>
          </View>
        );
      })}
    </DashboardLayout>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ backgroundColor: active ? colors.primary : '#E2E8F0', borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}
    >
      <Text style={{ color: active ? '#FFFFFF' : colors.textPrimary, fontFamily: typography.bodyMedium }}>{label}</Text>
    </Pressable>
  );
}

function splitSymptoms(value: string) {
  return value
    .split(/\r?\n|,/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getRecommendedSpecialization(category: string, disease: Disease) {
  const mappings: Record<string, string> = {
    'skin diseases': 'Dermatology',
    'heart diseases': 'Cardiology',
    'dental diseases': 'Dentistry',
  };

  return mappings[category.trim().toLowerCase()] ?? inferSpecialization(disease.disease_name);
}

function inferSpecialization(name: string) {
  const normalized = name.toLowerCase();
  if (normalized.includes('skin') || normalized.includes('acne') || normalized.includes('eczema')) return 'Dermatology';
  if (normalized.includes('heart') || normalized.includes('hypertension') || normalized.includes('angina')) return 'Cardiology';
  if (normalized.includes('dental') || normalized.includes('gum') || normalized.includes('tooth')) return 'Dentistry';
  return 'General Physician';
}

function matchesSpecialization(doctor: DoctorProfile, target: string) {
  const doctorSpec = doctor.specialization.trim().toLowerCase();
  const value = target.trim().toLowerCase();
  return doctorSpec === value || doctorSpec.includes(value) || value.includes(doctorSpec);
}

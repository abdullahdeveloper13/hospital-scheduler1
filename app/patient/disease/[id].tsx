import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Badge, type BadgeTone } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { DoctorCard } from '@components/cards/DoctorCard';
import { HospitalCard } from '@components/cards/HospitalCard';
import { getDisease } from '@services/diseaseService';
import { colors, radius, spacing, typography } from '@constants/theme';

function severityTone(severity?: string | null): BadgeTone {
  const value = (severity ?? '').toLowerCase();
  if (value === 'high' || value === 'severe') return 'danger';
  if (value === 'moderate') return 'warning';
  if (value === 'low' || value === 'mild') return 'success';
  return 'neutral';
}

export default function DiseaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const query = useQuery({
    queryKey: ['disease-detail', id],
    enabled: !!id,
    queryFn: () => getDisease(id!),
  });

  if (query.isLoading) {
    return (
      <Screen>
        <Skeleton height={40} />
        <Skeleton height={180} />
        <Skeleton height={140} />
      </Screen>
    );
  }

  if (!query.data) {
    return (
      <Screen>
        <ScreenHeader title="Condition" back />
        <Card>
          <EmptyState icon="pulse-outline" title="Condition not found" subtitle="This entry may no longer be available." />
        </Card>
      </Screen>
    );
  }

  const { disease, hospitals, doctors } = query.data;

  return (
    <Screen>
      <ScreenHeader title="Health information" back />

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: radius.md,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="pulse" size={24} color={colors.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 22, letterSpacing: -0.3 }}>
              {disease.name}
            </Text>
            <Text style={{ color: colors.secondaryDark, fontFamily: typography.bodyMedium, fontSize: 13, marginTop: 2 }}>
              {disease.category ?? 'General health'}
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' }}>
              {disease.severity ? <Badge label={`${disease.severity} severity`} tone={severityTone(disease.severity)} /> : null}
              {disease.body_system ? <Badge label={disease.body_system} tone="neutral" /> : null}
              {disease.icd10_code ? <Badge label={`ICD-10 ${disease.icd10_code}`} tone="info" /> : null}
            </View>
          </View>
        </View>
        {disease.overview || disease.description ? (
          <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, lineHeight: 20, marginTop: spacing.md }}>
            {disease.overview ?? disease.description}
          </Text>
        ) : null}
      </Card>

      {disease.symptoms.length > 0 ? (
        <Card>
          <Text style={sectionTitle}>Common signs and symptoms</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {disease.symptoms.map((symptom) => (
              <Badge key={symptom} label={symptom} tone="neutral" />
            ))}
          </View>
        </Card>
      ) : null}

      {disease.causes ? <InfoCard title="Possible causes" body={disease.causes} icon="search-outline" /> : null}
      {disease.risk_factors ? <InfoCard title="Risk factors" body={disease.risk_factors} icon="warning-outline" /> : null}
      {disease.prevention ? <InfoCard title="Prevention" body={disease.prevention} icon="shield-checkmark-outline" /> : null}
      {disease.treatments ? <InfoCard title="Treatment approaches" body={disease.treatments} icon="medkit-outline" /> : null}

      {doctors.length > 0 ? (
        <View>
          <Text style={sectionTitle}>Doctors who can help</Text>
          <View style={{ gap: spacing.sm }}>
            {doctors.map((doctor) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                onPress={() => router.push(`/patient/doctor/${doctor.id}` as never)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {hospitals.length > 0 ? (
        <View>
          <Text style={sectionTitle}>Hospitals with relevant care</Text>
          <View style={{ gap: spacing.sm }}>
            {hospitals.map((hospital) => (
              <HospitalCard
                key={hospital.id}
                hospital={hospital}
                onPress={() => router.push(`/patient/hospital/${hospital.id}` as never)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <Card style={{ backgroundColor: colors.warningSoft, borderColor: '#FDE68A' }}>
        <Text style={{ color: '#92400E', fontFamily: typography.headingSemiBold, fontSize: 14 }}>Important</Text>
        <Text style={{ color: '#92400E', fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18, marginTop: 2 }}>
          This information is educational and is not a diagnosis. Symptoms can have many causes. Speak with a qualified
          clinician before changing any treatment. Seek urgent help for severe or sudden symptoms.
        </Text>
        <View style={{ marginTop: spacing.sm }}>
          <Text style={{ color: '#92400E', fontFamily: typography.bodyRegular, fontSize: 11 }}>
            Source: {disease.source ?? 'General public health guidance'}
            {disease.review_status === 'pending_review' ? ' · Pending clinical review' : ''}
          </Text>
        </View>
      </Card>

      <AppButton
        title="Find a doctor"
        icon="search-outline"
        fullWidth
        onPress={() =>
          router.push(
            `/patient/doctors?specialization=${encodeURIComponent(disease.recommended_specialization ?? '')}` as never
          )
        }
      />
    </Screen>
  );
}

function InfoCard({ title, body, icon }: { title: string; body: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
        <Ionicons name={icon} size={17} color={colors.primary} />
        <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>{title}</Text>
      </View>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, lineHeight: 20 }}>
        {body}
      </Text>
    </Card>
  );
}

const sectionTitle = {
  color: colors.textPrimary,
  fontFamily: typography.headingSemiBold,
  fontSize: 15,
  marginBottom: spacing.sm,
} as const;

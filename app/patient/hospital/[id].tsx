import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Chip } from '@components/ui/Chip';
import { AppButton } from '@components/ui/AppButton';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { DoctorCard } from '@components/cards/DoctorCard';
import { DiseaseCard } from '@components/cards/DiseaseCard';
import { getHospital } from '@services/hospitalService';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function HospitalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const query = useQuery({
    queryKey: ['hospital-detail', id],
    enabled: !!id,
    queryFn: () => getHospital(id!),
  });

  if (query.isLoading) {
    return (
      <Screen>
        <Skeleton height={40} />
        <Skeleton height={150} />
        <Skeleton height={120} />
      </Screen>
    );
  }

  if (!query.data) {
    return (
      <Screen>
        <ScreenHeader title="Hospital" back />
        <Card>
          <EmptyState icon="business-outline" title="Hospital not found" subtitle="This hospital may no longer be listed." />
        </Card>
      </Screen>
    );
  }

  const { hospital, doctors, specialties, diseases } = query.data;

  return (
    <Screen>
      <ScreenHeader title="Hospital profile" back />

      <Card>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: radius.lg,
              backgroundColor: colors.secondarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="business" size={30} color={colors.secondaryDark} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 21, letterSpacing: -0.3 }}>
              {hospital.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
              <Ionicons name="location-outline" size={14} color={colors.textMuted} />
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, flex: 1 }}>
                {hospital.address}, {hospital.city}
              </Text>
            </View>
            {hospital.operating_hours ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Ionicons name="time-outline" size={13} color={colors.textMuted} />
                <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                  {hospital.operating_hours}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {hospital.description ? (
          <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, lineHeight: 19, marginTop: spacing.md }}>
            {hospital.description}
          </Text>
        ) : null}

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, flexWrap: 'wrap' }}>
          <AppButton
            title={`View ${doctors.length} doctor${doctors.length === 1 ? '' : 's'}`}
            icon="medkit-outline"
            onPress={() => router.push(`/patient/doctors?hospitalId=${hospital.id}` as never)}
          />
          {hospital.phone ? (
            <AppButton title="Call hospital" variant="outline" icon="call-outline" onPress={() => undefined} />
          ) : null}
        </View>
      </Card>

      {(hospital.departments ?? []).length > 0 || (hospital.facilities ?? []).length > 0 ? (
        <Card>
          <Text style={sectionTitle}>Departments & facilities</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {[...(hospital.departments ?? []), ...(hospital.facilities ?? [])].map((item) => (
              <Badge key={item} label={item} tone="neutral" />
            ))}
          </View>
          {hospital.phone || hospital.email ? (
            <View style={{ marginTop: spacing.md, gap: 4 }}>
              {hospital.phone ? <Text style={bodyText}>Phone: {hospital.phone}</Text> : null}
              {hospital.email ? <Text style={bodyText}>Email: {hospital.email}</Text> : null}
            </View>
          ) : null}
        </Card>
      ) : null}

      {specialties.length > 0 ? (
        <Card>
          <Text style={sectionTitle}>Specialties</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {specialties.map((item) => (
              <Chip
                key={item}
                label={item}
                onPress={() => router.push(`/patient/doctors?specialization=${encodeURIComponent(item)}` as never)}
              />
            ))}
          </View>
        </Card>
      ) : null}

      <View>
        <Text style={sectionTitle}>Doctors at this hospital</Text>
        {doctors.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            {doctors.map((doctor) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                onPress={() => router.push(`/patient/doctor/${doctor.id}` as never)}
              />
            ))}
          </View>
        ) : (
          <Card>
            <EmptyState icon="medkit-outline" title="No doctors listed" subtitle="Contact the hospital for current availability." />
          </Card>
        )}
      </View>

      {diseases.length > 0 ? (
        <View>
          <Text style={sectionTitle}>Related conditions</Text>
          <View style={{ gap: spacing.sm }}>
            {diseases.map((disease) => (
              <DiseaseCard
                key={disease.id}
                disease={disease}
                onPress={() => router.push(`/patient/disease/${disease.id}` as never)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const sectionTitle = {
  color: colors.textPrimary,
  fontFamily: typography.headingSemiBold,
  fontSize: 15,
  marginBottom: spacing.sm,
} as const;

const bodyText = {
  color: colors.textSecondary,
  fontFamily: typography.bodyRegular,
  fontSize: 13,
  lineHeight: 19,
} as const;

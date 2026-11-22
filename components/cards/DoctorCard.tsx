import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { DoctorProfile } from '@app-types/domain';

export function doctorDisplayName(doctor: DoctorProfile | null | undefined): string {
  return doctor?.doctor_name || doctor?.user?.full_name || 'Doctor';
}

export function DoctorCard({ doctor, onPress }: { doctor: DoctorProfile; onPress?: () => void }) {
  const name = doctorDisplayName(doctor);
  const days = (doctor.consultation_days ?? []).slice(0, 3);

  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <Avatar name={name} uri={doctor.profile_photo_url ?? doctor.user?.avatar_url} size={52} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 16 }}>
                {name}
              </Text>
              <Text numberOfLines={1} style={{ color: colors.primary, fontFamily: typography.bodyMedium, fontSize: 13, marginTop: 1 }}>
                {doctor.specialization}
              </Text>
            </View>
            {doctor.is_active === false ? <Badge label="Inactive" tone="danger" size="sm" /> : null}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs }}>
            <Ionicons name="business-outline" size={13} color={colors.textMuted} />
            <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, flex: 1 }}>
              {doctor.hospital_name ?? doctor.hospital?.name ?? 'Hospital not listed'}
              {doctor.hospital_city ? ` · ${doctor.hospital_city}` : ''}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm, flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Ionicons name="star" size={13} color={colors.warning} />
              <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 12 }}>
                {Number(doctor.rating ?? 0).toFixed(1)}
              </Text>
              <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 11 }}>
                ({doctor.review_count ?? 0})
              </Text>
            </View>
            <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
              {doctor.experience_years} yrs exp
            </Text>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 12 }}>
              ${Number(doctor.consultation_fee ?? 0).toFixed(0)} visit
            </Text>
          </View>
        </View>
      </View>

      {days.length > 0 || doctor.consultation_time ? (
        <View
          style={{
            marginTop: spacing.md,
            paddingTop: spacing.sm,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            flexWrap: 'wrap',
          }}
        >
          <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
          <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11 }}>
            {days.length > 0 ? days.join(' · ') : 'Schedule on request'}
            {doctor.consultation_time ? ` · ${doctor.consultation_time}` : ''}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

export function DoctorAvatarStack({ doctors }: { doctors: DoctorProfile[] }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {doctors.slice(0, 4).map((doctor, index) => (
        <View key={doctor.id} style={{ marginLeft: index === 0 ? 0 : -10 }}>
          <View style={{ borderWidth: 2, borderColor: colors.surface, borderRadius: radius.full }}>
            <Avatar name={doctorDisplayName(doctor)} uri={doctor.profile_photo_url ?? doctor.user?.avatar_url} size={32} />
          </View>
        </View>
      ))}
    </View>
  );
}

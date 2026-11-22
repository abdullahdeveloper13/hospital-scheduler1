import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { Hospital } from '@app-types/domain';

export function HospitalCard({ hospital, onPress }: { hospital: Hospital; onPress?: () => void }) {
  const specialties = (hospital.specialties ?? hospital.departments ?? []).slice(0, 3);

  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: radius.md,
            backgroundColor: colors.secondarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="business" size={24} color={colors.secondaryDark} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
            <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 16 }}>
              {hospital.name}
            </Text>
            {hospital.is_published === false ? <Badge label="Draft" tone="warning" size="sm" /> : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Ionicons name="location-outline" size={13} color={colors.textMuted} />
            <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, flex: 1 }}>
              {hospital.address}, {hospital.city}
            </Text>
          </View>
          {hospital.description ? (
            <Text numberOfLines={2} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: spacing.xs, lineHeight: 17 }}>
              {hospital.description}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <Ionicons name="medkit-outline" size={13} color={colors.primary} />
          <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 12 }}>
            {hospital.doctor_count ?? 0} doctors
          </Text>
        </View>
        {specialties.map((item) => (
          <Badge key={item} label={item} tone="neutral" size="sm" />
        ))}
      </View>
    </Card>
  );
}

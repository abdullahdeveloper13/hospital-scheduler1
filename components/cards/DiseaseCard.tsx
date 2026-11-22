import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Badge, type BadgeTone } from '@components/ui/Badge';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { Disease } from '@app-types/domain';

function severityTone(severity?: string | null): BadgeTone {
  const value = (severity ?? '').toLowerCase();
  if (value === 'high' || value === 'severe') return 'danger';
  if (value === 'moderate') return 'warning';
  if (value === 'low' || value === 'mild') return 'success';
  return 'neutral';
}

export function DiseaseCard({ disease, onPress }: { disease: Disease; onPress?: () => void }) {
  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: radius.md,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="pulse" size={22} color={colors.primary} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
            <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 16 }}>
              {disease.name}
            </Text>
            {disease.severity ? <Badge label={disease.severity} tone={severityTone(disease.severity)} size="sm" /> : null}
          </View>
          <Text numberOfLines={1} style={{ color: colors.secondaryDark, fontFamily: typography.bodyMedium, fontSize: 12, marginTop: 1 }}>
            {disease.category ?? 'General health'}
          </Text>
          {disease.symptoms.length > 0 ? (
            <Text numberOfLines={2} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: spacing.xs, lineHeight: 17 }}>
              Common signs: {disease.symptoms.slice(0, 4).join(', ')}
            </Text>
          ) : disease.description ? (
            <Text numberOfLines={2} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: spacing.xs, lineHeight: 17 }}>
              {disease.description}
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

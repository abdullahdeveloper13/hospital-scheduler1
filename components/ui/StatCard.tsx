import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { colors, radius, spacing, typography } from '@constants/theme';

export function StatCard({
  label,
  value,
  icon,
  tone = 'primary',
  caption,
}: {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'secondary';
  caption?: string;
}) {
  const tones = {
    primary: { bg: colors.primarySoft, fg: colors.primaryDark },
    success: { bg: colors.successSoft, fg: '#047857' },
    warning: { bg: colors.warningSoft, fg: '#B45309' },
    danger: { bg: colors.dangerSoft, fg: '#B91C1C' },
    secondary: { bg: colors.secondarySoft, fg: colors.secondaryDark },
  }[tone];

  return (
    <Card style={{ flex: 1, minWidth: 150 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: radius.md,
            backgroundColor: tones.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={19} color={tones.fg} />
        </View>
      </View>
      <Text style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 26, marginTop: spacing.md }}>
        {value}
      </Text>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, marginTop: 2 }}>
        {label}
      </Text>
      {caption ? (
        <Text style={{ color: tones.fg, fontFamily: typography.bodyMedium, fontSize: 11, marginTop: spacing.sm }}>
          {caption}
        </Text>
      ) : null}
    </Card>
  );
}

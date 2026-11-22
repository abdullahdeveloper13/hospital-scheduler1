import React from 'react';
import { Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { AppointmentStatus } from '@app-types/domain';

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const tones: Record<BadgeTone, { bg: string; text: string }> = {
  primary: { bg: colors.primarySoft, text: colors.primaryDark },
  success: { bg: colors.successSoft, text: '#047857' },
  warning: { bg: colors.warningSoft, text: '#B45309' },
  danger: { bg: colors.dangerSoft, text: '#B91C1C' },
  neutral: { bg: colors.surfaceMuted, text: colors.textSecondary },
  info: { bg: '#EFF6FF', text: '#1D4ED8' },
};

export function statusTone(status: AppointmentStatus | string | null | undefined): BadgeTone {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return 'success';
    case 'pending':
      return 'warning';
    case 'rejected':
    case 'cancelled':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function Badge({
  label,
  tone = 'neutral',
  size = 'md',
}: {
  label: string;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
}) {
  const palette = tones[tone];
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: palette.bg,
        borderRadius: radius.full,
        paddingHorizontal: size === 'sm' ? spacing.sm : spacing.md,
        paddingVertical: size === 'sm' ? 2 : 4,
      }}
    >
      <Text
        style={{
          color: palette.text,
          fontFamily: typography.bodyMedium,
          fontSize: size === 'sm' ? 10 : 11,
          letterSpacing: 0.3,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Text>
    </View>
  );
}

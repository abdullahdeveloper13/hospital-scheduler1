import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@components/ui/AppButton';
import { colors, radius, spacing, typography } from '@constants/theme';

export function EmptyState({
  title,
  subtitle,
  icon = 'sparkles-outline',
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  icon?: keyof typeof Ionicons.glyphMap;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg }}>
      <View
        style={{
          width: 58,
          height: 58,
          borderRadius: radius.full,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={26} color={colors.primary} />
      </View>
      <Text style={{ marginTop: spacing.md, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 17 }}>
        {title}
      </Text>
      <Text
        style={{
          marginTop: spacing.xs,
          textAlign: 'center',
          color: colors.textSecondary,
          fontFamily: typography.bodyRegular,
          fontSize: 13,
          maxWidth: 340,
          lineHeight: 19,
        }}
      >
        {subtitle}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.lg }}>
          <AppButton title={actionLabel} onPress={onAction} variant="outline" size="sm" />
        </View>
      ) : null}
    </View>
  );
}

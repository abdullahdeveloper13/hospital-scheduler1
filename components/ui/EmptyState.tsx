import React from 'react';
import { Text, View } from 'react-native';
import { typography, colors, spacing } from '@constants/theme';

export function EmptyState({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={{ padding: spacing.xl, alignItems: 'center' }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 20, color: colors.textPrimary }}>{title}</Text>
      <Text
        style={{
          marginTop: spacing.sm,
          textAlign: 'center',
          fontFamily: typography.bodyRegular,
          color: colors.textSecondary,
        }}
      >
        {subtitle}
      </Text>
    </View>
  );
}

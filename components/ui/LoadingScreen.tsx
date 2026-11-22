import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { BrandLogo } from '@components/ui/BrandLogo';
import { colors, spacing, typography } from '@constants/theme';

export function LoadingScreen({ label = 'Preparing your care space…' }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: spacing.xl }}>
      <BrandLogo />
      <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      <Text style={{ marginTop: spacing.md, color: colors.textSecondary, fontFamily: typography.bodyRegular }}>
        {label}
      </Text>
    </View>
  );
}

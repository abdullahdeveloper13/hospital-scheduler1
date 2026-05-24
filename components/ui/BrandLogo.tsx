import React from 'react';
import { Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@constants/theme';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View
        style={{
          width: compact ? 44 : 56,
          height: compact ? 44 : 56,
          borderRadius: radius.md,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: colors.primary,
          shadowOpacity: 0.22,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 5,
        }}
      >
        <View
          style={{
            width: compact ? 24 : 30,
            height: compact ? 24 : 30,
            borderRadius: radius.sm,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ width: compact ? 5 : 6, height: compact ? 18 : 22, borderRadius: 3, backgroundColor: colors.secondary }} />
          <View
            style={{
              position: 'absolute',
              width: compact ? 18 : 22,
              height: compact ? 5 : 6,
              borderRadius: 3,
              backgroundColor: colors.secondary,
            }}
          />
        </View>
      </View>
      {!compact && (
        <View>
          <Text style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 24 }}>
            CareSlot
          </Text>
          <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, marginTop: 1 }}>
            Hospital Scheduler
          </Text>
        </View>
      )}
    </View>
  );
}

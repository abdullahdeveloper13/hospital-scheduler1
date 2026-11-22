import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, spacing, typography } from '@constants/theme';

export function BrandLogo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  const markSize = compact ? 42 : 52;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <LinearGradient
        colors={[colors.primary, colors.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: markSize,
          height: markSize,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: markSize * 0.5, height: markSize * 0.5, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              position: 'absolute',
              width: markSize * 0.16,
              height: markSize * 0.5,
              borderRadius: 3,
              backgroundColor: colors.white,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: markSize * 0.5,
              height: markSize * 0.16,
              borderRadius: 3,
              backgroundColor: colors.white,
            }}
          />
        </View>
      </LinearGradient>

      {!compact ? (
        <View>
          <Text
            style={{
              color: light ? colors.white : colors.textPrimary,
              fontFamily: typography.headingBold,
              fontSize: 23,
              letterSpacing: -0.4,
            }}
          >
            CareSlot
          </Text>
          <Text
            style={{
              color: light ? 'rgba(255,255,255,0.75)' : colors.textSecondary,
              fontFamily: typography.bodyRegular,
              fontSize: 12,
              marginTop: 1,
              letterSpacing: 0.3,
            }}
          >
            Hospital Scheduler
          </Text>
        </View>
      ) : null}
    </View>
  );
}

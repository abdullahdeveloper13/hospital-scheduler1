import React from 'react';
import { Image, Text, View } from 'react-native';
import { colors, typography } from '@constants/theme';

export function initialsOf(name?: string | null, fallback = 'U'): string {
  const parts = (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) return fallback;
  return parts.map((part) => part[0]?.toUpperCase()).join('');
}

export function Avatar({
  name,
  uri,
  size = 44,
  tone = 'primary',
}: {
  name?: string | null;
  uri?: string | null;
  size?: number;
  tone?: 'primary' | 'secondary' | 'neutral';
}) {
  const background =
    tone === 'secondary' ? colors.secondarySoft : tone === 'neutral' ? colors.surfaceMuted : colors.primarySoft;
  const color = tone === 'secondary' ? colors.secondaryDark : tone === 'neutral' ? colors.textSecondary : colors.primaryDark;

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceMuted }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color, fontFamily: typography.headingSemiBold, fontSize: Math.round(size * 0.36) }}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

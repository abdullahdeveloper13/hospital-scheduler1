import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { colors, spacing, radius, typography } from '@constants/theme';

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
}

export function AppButton({ title, onPress, loading = false, variant = 'primary' }: Props) {
  const backgroundColor =
    variant === 'primary' ? colors.primary : variant === 'secondary' ? colors.secondary : 'transparent';
  const textColor = variant === 'ghost' ? colors.primary : '#FFFFFF';

  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor,
        borderRadius: radius.lg,
        paddingVertical: spacing.md,
        alignItems: 'center',
      }}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={{ color: textColor, fontFamily: typography.button, fontSize: 16 }}>{title}</Text>
      )}
    </Pressable>
  );
}

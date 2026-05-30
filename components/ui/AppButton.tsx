import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, Text, ViewStyle } from 'react-native';
import { colors, spacing, radius, typography } from '@constants/theme';

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AppButton({ title, onPress, loading = false, variant = 'primary', disabled = false, style }: Props) {
  const backgroundColor =
    variant === 'primary' ? colors.primary : variant === 'secondary' ? colors.secondary : 'transparent';
  const textColor = variant === 'ghost' ? colors.primary : '#FFFFFF';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        {
        backgroundColor,
        borderRadius: radius.lg,
        paddingVertical: spacing.md,
        alignItems: 'center',
        opacity: disabled ? 0.6 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={{ color: textColor, fontFamily: typography.button, fontSize: 16 }}>{title}</Text>
      )}
    </Pressable>
  );
}

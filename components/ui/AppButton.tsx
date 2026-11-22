import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@constants/theme';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'subtle';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const heights: Record<Size, number> = { sm: 38, md: 46, lg: 54 };
const fontSizes: Record<Size, number> = { sm: 13, md: 15, lg: 16 };

function palette(variant: Variant) {
  switch (variant) {
    case 'secondary':
      return { background: colors.secondary, border: colors.secondary, text: colors.white };
    case 'outline':
      return { background: colors.surface, border: colors.borderStrong, text: colors.textPrimary };
    case 'ghost':
      return { background: 'transparent', border: 'transparent', text: colors.primary };
    case 'danger':
      return { background: colors.danger, border: colors.danger, text: colors.white };
    case 'subtle':
      return { background: colors.primarySoft, border: colors.primarySoft, text: colors.primaryDark };
    default:
      return { background: colors.primary, border: colors.primary, text: colors.white };
  }
}

export function AppButton({
  title,
  onPress,
  loading = false,
  variant = 'primary',
  size = 'md',
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  style,
  textStyle,
}: Props) {
  const tone = palette(variant);
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          minHeight: heights[size],
          paddingHorizontal: size === 'sm' ? spacing.md : spacing.lg,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: tone.border,
          backgroundColor: tone.background,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          opacity: isDisabled ? 0.55 : pressed ? 0.82 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tone.text} size="small" />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {icon && iconPosition === 'left' ? <Ionicons name={icon} size={fontSizes[size] + 3} color={tone.text} /> : null}
          <Text
            style={[
              {
                color: tone.text,
                fontFamily: typography.button,
                fontSize: fontSizes[size],
                letterSpacing: 0.1,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {icon && iconPosition === 'right' ? <Ionicons name={icon} size={fontSizes[size] + 3} color={tone.text} /> : null}
        </View>
      )}
    </Pressable>
  );
}

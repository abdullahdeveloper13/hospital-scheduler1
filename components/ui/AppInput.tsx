import React, { useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  TextInputProps,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@constants/theme';

interface Props extends Omit<TextInputProps, 'style'> {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  containerStyle?: StyleProp<ViewStyle>;
}

export function AppInput({
  label,
  value,
  onChangeText,
  error,
  hint,
  required = false,
  leftIcon,
  secureTextEntry = false,
  multiline = false,
  numberOfLines,
  containerStyle,
  editable = true,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderColor = error ? colors.danger : focused ? colors.primary : colors.borderStrong;

  return (
    <View style={[{ marginBottom: spacing.md }, containerStyle]}>
      {label ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, gap: 3 }}>
          <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 14 }}>{label}</Text>
          {required ? <Text style={{ color: colors.danger, fontFamily: typography.bodyMedium }}>*</Text> : null}
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          borderWidth: 1,
          borderColor,
          borderRadius: radius.md,
          backgroundColor: editable ? colors.surface : colors.surfaceMuted,
          paddingHorizontal: spacing.md,
          minHeight: multiline ? 108 : 48,
        }}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={19}
            color={focused ? colors.primary : colors.textMuted}
            style={{ marginRight: spacing.sm, marginTop: multiline ? spacing.md : 0 }}
          />
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={secureTextEntry && !revealed}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          placeholderTextColor={colors.textMuted}
          style={[
            {
              flex: 1,
              color: colors.textPrimary,
              fontFamily: typography.bodyRegular,
              fontSize: 15,
              paddingVertical: multiline ? spacing.md : spacing.sm,
              minHeight: multiline ? 100 : 44,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            { outlineStyle: 'none' } as object,
          ]}
          {...rest}
        />

        {secureTextEntry ? (
          <Pressable onPress={() => setRevealed((current) => !current)} hitSlop={10} style={{ paddingLeft: spacing.sm }}>
            <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text style={{ color: colors.danger, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: spacing.xs }}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: spacing.xs }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

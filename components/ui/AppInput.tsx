import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { colors, radius, spacing, typography } from '@constants/theme';

interface Props {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  error?: string;
}

export function AppInput({
  label,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  error,
}: Props) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={{ fontFamily: typography.bodyMedium, marginBottom: spacing.sm, color: colors.textPrimary }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        style={{
          borderWidth: 1,
          borderColor: error ? colors.danger : '#CBD5E1',
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.md,
          fontFamily: typography.bodyRegular,
          color: colors.textPrimary,
          backgroundColor: '#FFFFFF',
        }}
      />
      {!!error && (
        <Text style={{ color: colors.danger, marginTop: spacing.xs, fontFamily: typography.bodyRegular }}>{error}</Text>
      )}
    </View>
  );
}

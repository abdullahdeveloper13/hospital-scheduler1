import React from 'react';
import { View } from 'react-native';
import { BlurView } from 'expo-blur';
import { radius, spacing } from '@constants/theme';

export function GlassCard({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: radius.xl, overflow: 'hidden' }}>
      <BlurView intensity={30} tint="light" style={{ padding: spacing.lg }}>
        {children}
      </BlurView>
    </View>
  );
}

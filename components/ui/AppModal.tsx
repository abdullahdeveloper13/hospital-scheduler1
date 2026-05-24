import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@constants/theme';

export function AppModal({
  visible,
  title,
  children,
  onClose,
}: {
  visible: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 23, 42, 0.42)',
          justifyContent: 'center',
          padding: spacing.lg,
        }}
      >
        <View style={{ backgroundColor: colors.card, borderRadius: radius.md, maxHeight: '86%', overflow: 'hidden' }}>
          <View
            style={{
              padding: spacing.lg,
              borderBottomWidth: 1,
              borderBottomColor: '#E2E8F0',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 20 }}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={{ color: colors.textSecondary, fontFamily: typography.headingSemiBold, fontSize: 22 }}>x</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: spacing.lg }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

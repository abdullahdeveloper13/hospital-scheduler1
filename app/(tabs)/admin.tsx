import React from 'react';
import { ScrollView } from 'react-native';
import { EmptyState } from '@components/ui/EmptyState';
import { colors } from '@constants/theme';

export default function AdminTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ flexGrow: 1 }}>
      <EmptyState
        title="Admin panel scaffold"
        subtitle="Doctor management, appointment moderation, revenue metrics, and hospital management logic are covered in architecture docs and SQL policy layers."
      />
    </ScrollView>
  );
}

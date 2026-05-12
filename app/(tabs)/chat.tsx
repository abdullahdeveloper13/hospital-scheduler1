import React from 'react';
import { ScrollView } from 'react-native';
import { EmptyState } from '@components/ui/EmptyState';
import { colors } from '@constants/theme';

export default function ChatTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ flexGrow: 1 }}>
      <EmptyState
        title="Realtime chat ready"
        subtitle="Supabase Realtime subscription helper is implemented. Bind chat UI list and composer to start live doctor-patient messaging."
      />
    </ScrollView>
  );
}

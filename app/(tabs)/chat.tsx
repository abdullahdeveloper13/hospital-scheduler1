import React from 'react';
import { ScrollView } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { EmptyState } from '@components/ui/EmptyState';

export default function ChatTab() {
  return (
    <DashboardLayout>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <EmptyState
          title="Realtime chat ready"
          subtitle="Supabase Realtime subscription helper is implemented. Bind chat UI list and composer to start live doctor-patient messaging."
        />
      </ScrollView>
    </DashboardLayout>
  );
}

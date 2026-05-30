import React from 'react';
import { ScrollView } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { EmptyState } from '@components/ui/EmptyState';

export default function PaymentsTab() {
  return (
    <DashboardLayout>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <EmptyState
          title="Stripe flow scaffolded"
          subtitle="Payment status tracking is modeled in SQL. Add Stripe PaymentSheet and edge-function webhook validation for production completion."
        />
      </ScrollView>
    </DashboardLayout>
  );
}

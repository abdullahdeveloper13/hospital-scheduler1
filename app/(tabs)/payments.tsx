import React from 'react';
import { ScrollView } from 'react-native';
import { EmptyState } from '@components/ui/EmptyState';
import { colors } from '@constants/theme';

export default function PaymentsTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ flexGrow: 1 }}>
      <EmptyState
        title="Stripe flow scaffolded"
        subtitle="Payment status tracking is modeled in SQL. Add Stripe PaymentSheet and edge-function webhook validation for production completion."
      />
    </ScrollView>
  );
}

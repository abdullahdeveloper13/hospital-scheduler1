import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { EmptyState } from '@components/ui/EmptyState';
import { colors, spacing, typography } from '@constants/theme';

export default function DoctorsTab() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 26, color: colors.textPrimary }}>Doctors</Text>
      <View style={{ marginTop: spacing.xl }}>
        <EmptyState
          title="Doctor discovery module"
          subtitle="Search, filters, ratings, qualifications, fee, and realtime availability are scaffolded in service layer and ready to connect to UI cards."
        />
      </View>
    </ScrollView>
  );
}

import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { colors, spacing, typography } from '@constants/theme';
import { GlassCard } from '@components/ui/GlassCard';
import { Skeleton } from '@components/ui/Skeleton';

export default function HomeTab() {
  const loading = false;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, color: colors.textPrimary }}>
        Find Your Doctor
      </Text>
      <Text style={{ marginTop: spacing.sm, fontFamily: typography.bodyRegular, color: colors.textSecondary }}>
        Search doctors, book appointments, and chat in real-time.
      </Text>

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        {loading ? (
          <>
            <Skeleton height={120} />
            <Skeleton height={120} />
          </>
        ) : (
          <>
            <GlassCard>
              <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 20, color: colors.textPrimary }}>
                Upcoming Appointment
              </Text>
              <Text style={{ marginTop: spacing.sm, color: colors.textSecondary, fontFamily: typography.bodyRegular }}>
                Dr. Amelia Carter · Cardiology · Tomorrow 10:30 AM
              </Text>
            </GlassCard>
            <GlassCard>
              <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 20, color: colors.textPrimary }}>
                Recommended Doctors
              </Text>
              <Text style={{ marginTop: spacing.sm, color: colors.textSecondary, fontFamily: typography.bodyRegular }}>
                Personalized recommendations based on your history and preferences.
              </Text>
            </GlassCard>
          </>
        )}
      </View>
    </ScrollView>
  );
}

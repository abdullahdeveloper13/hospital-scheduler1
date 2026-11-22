import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@components/ui/Screen';
import { SectionHeader } from '@components/ui/SectionHeader';
import { SearchBar } from '@components/ui/SearchBar';
import { Card } from '@components/ui/Card';
import { Chip } from '@components/ui/Chip';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { DoctorCard } from '@components/cards/DoctorCard';
import { AppointmentCard } from '@components/cards/AppointmentCard';
import { useSessionStore } from '@store/useSessionStore';
import { getUpcomingAppointments } from '@services/appointmentService';
import { listDoctors } from '@services/doctorService';
import { listDiseaseCategories } from '@services/diseaseService';
import { SPECIALIZATIONS } from '@constants/index';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function PatientHomeScreen() {
  const user = useSessionStore((s) => s.user);
  const [search, setSearch] = useState('');

  const appointments = useQuery({
    queryKey: ['patient-upcoming', user?.id],
    enabled: !!user?.id,
    queryFn: () => getUpcomingAppointments(user!.id, 'patient', 4),
  });

  const doctors = useQuery({
    queryKey: ['patient-recommended-doctors'],
    queryFn: () => listDoctors({}),
  });

  const categories = useQuery({
    queryKey: ['disease-categories'],
    queryFn: listDiseaseCategories,
  });

  const refresh = () => {
    appointments.refetch();
    doctors.refetch();
    categories.refetch();
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.full_name?.split(' ')[0] ?? 'there';

  const goSearch = () => {
    router.push(`/patient/doctors?search=${encodeURIComponent(search.trim())}` as never);
  };

  return (
    <Screen refreshing={appointments.isRefetching || doctors.isRefetching} onRefresh={refresh}>
      <LinearGradient
        colors={[colors.primary, '#1E40AF', colors.secondaryDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radius.xl, padding: spacing.xl, gap: spacing.lg }}
      >
        <View>
          <Text style={{ color: 'rgba(255,255,255,0.78)', fontFamily: typography.bodyRegular, fontSize: 13 }}>
            {greeting},
          </Text>
          <Text style={{ color: colors.white, fontFamily: typography.headingBold, fontSize: 26, letterSpacing: -0.5, marginTop: 2 }}>
            {firstName}
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.82)', fontFamily: typography.bodyRegular, fontSize: 13, marginTop: spacing.xs }}>
            Find care, book a visit and keep your health organized.
          </Text>
        </View>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.md }}>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search doctors, hospitals or conditions"
            onSubmitEditing={goSearch}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          <QuickAction icon="medkit-outline" label="Find a doctor" onPress={() => router.push('/patient/doctors' as never)} />
          <QuickAction icon="business-outline" label="Hospitals" onPress={() => router.push('/patient/hospitals' as never)} />
          <QuickAction icon="pulse-outline" label="Conditions" onPress={() => router.push('/patient/diseases' as never)} />
        </View>
      </LinearGradient>

      <View>
        <SectionHeader
          title="Upcoming visits"
          subtitle="Your confirmed and pending appointments"
          actionLabel="See all"
          onAction={() => router.push('/patient/appointments' as never)}
        />
        {appointments.isLoading ? (
          <View style={{ gap: spacing.sm }}>
            <Skeleton height={92} />
            <Skeleton height={92} />
          </View>
        ) : appointments.data && appointments.data.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            {appointments.data.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} role="patient" />
            ))}
          </View>
        ) : (
          <Card>
            <EmptyState
              icon="calendar-clear-outline"
              title="No upcoming visits"
              subtitle="Search for a doctor and choose a time that works for you."
              actionLabel="Find a doctor"
              onAction={() => router.push('/patient/doctors' as never)}
            />
          </Card>
        )}
      </View>

      <View>
        <SectionHeader
          title="Browse by specialty"
          subtitle="Start with the area of care you need"
          actionLabel="All doctors"
          onAction={() => router.push('/patient/doctors' as never)}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {SPECIALIZATIONS.slice(0, 10).map((item) => (
            <Chip
              key={item}
              label={item}
              onPress={() => router.push(`/patient/doctors?specialization=${encodeURIComponent(item)}` as never)}
            />
          ))}
        </View>
      </View>

      <View>
        <SectionHeader
          title="Top rated doctors"
          subtitle="Experienced specialists with patient reviews"
          actionLabel="View all"
          onAction={() => router.push('/patient/doctors' as never)}
        />
        {doctors.isLoading ? (
          <View style={{ gap: spacing.sm }}>
            <Skeleton height={124} />
            <Skeleton height={124} />
          </View>
        ) : doctors.data && doctors.data.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            {doctors.data.slice(0, 4).map((doctor) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                onPress={() => router.push(`/patient/doctor/${doctor.id}` as never)}
              />
            ))}
          </View>
        ) : (
          <Card>
            <EmptyState
              icon="medkit-outline"
              title="No doctors listed yet"
              subtitle="Doctors will appear here as hospitals publish their teams."
            />
          </Card>
        )}
      </View>

      <View>
        <SectionHeader
          title="Health library"
          subtitle="Educational information, not a diagnosis"
          actionLabel="Explore"
          onAction={() => router.push('/patient/diseases' as never)}
        />
        <Card>
          <View style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: radius.md,
                  backgroundColor: colors.secondarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="book-outline" size={20} color={colors.secondaryDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>
                  Understand common conditions
                </Text>
                <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2 }}>
                  Symptoms, prevention and when to seek care.
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {(categories.data ?? []).slice(0, 8).map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  onPress={() => router.push(`/patient/diseases?category=${encodeURIComponent(category.name)}` as never)}
                />
              ))}
            </View>
          </View>
        </Card>
      </View>

      <Card style={{ backgroundColor: colors.warningSoft, borderColor: '#FDE68A' }}>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Ionicons name="information-circle-outline" size={22} color="#B45309" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#92400E', fontFamily: typography.headingSemiBold, fontSize: 14 }}>
              When to seek urgent care
            </Text>
            <Text style={{ color: '#92400E', fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18, marginTop: 2 }}>
              For chest pain, severe breathing difficulty, sudden weakness or heavy bleeding, contact emergency services
              immediately. CareSlot is not an emergency service.
            </Text>
          </View>
        </View>
      </Card>
    </Screen>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.full,
        backgroundColor: 'rgba(255,255,255,0.14)',
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Ionicons name={icon} size={15} color={colors.white} />
      <Text style={{ color: colors.white, fontFamily: typography.bodyMedium, fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { addDays, format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { Chip } from '@components/ui/Chip';
import { AppButton } from '@components/ui/AppButton';
import { AppModal } from '@components/ui/AppModal';
import { AppInput } from '@components/ui/AppInput';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { getDoctor, getDoctorSlots } from '@services/doctorService';
import { requestAppointment } from '@services/appointmentService';
import { getOrCreateChat } from '@services/chatService';
import { doctorDisplayName } from '@components/cards/DoctorCard';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function DoctorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const [booking, setBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(addDays(new Date(), 1), 'yyyy-MM-dd'));
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const doctorQuery = useQuery({
    queryKey: ['doctor-detail', id],
    enabled: !!id,
    queryFn: () => getDoctor(id!),
  });

  const slots = useQuery({
    queryKey: ['doctor-slots', id, selectedDate],
    enabled: !!id && booking,
    queryFn: () => getDoctorSlots(id!, selectedDate),
  });

  const bookingMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSlot) throw new Error('Choose a time slot first.');
      const slot = slots.data?.find((item) => item.starts_at === selectedSlot);
      if (!slot) throw new Error('That slot is no longer available.');
      return requestAppointment({ doctorId: id!, startsAt: slot.starts_at, endsAt: slot.ends_at, notes });
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Request sent', message: 'The doctor will confirm your appointment.' });
      setBooking(false);
      setSelectedSlot(null);
      setNotes('');
      router.push('/patient/appointments' as never);
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not book', message: error?.message ?? 'Try another time.' }),
  });

  const doctor = doctorQuery.data;
  const name = doctorDisplayName(doctor);
  const availableSlots = useMemo(() => (slots.data ?? []).filter((slot) => slot.available), [slots.data]);

  const openChat = async () => {
    if (!user || !doctor) return;
    try {
      const chatId = await getOrCreateChat(user.id, doctor.id);
      router.push(`/patient/message/${chatId}` as never);
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not open chat', message: error?.message ?? 'Try again.' });
    }
  };

  if (doctorQuery.isLoading) {
    return (
      <Screen>
        <Skeleton height={40} />
        <Skeleton height={180} />
        <Skeleton height={120} />
      </Screen>
    );
  }

  if (!doctor) {
    return (
      <Screen>
        <ScreenHeader title="Doctor" back />
        <Card>
          <EmptyState icon="medkit-outline" title="Doctor not found" subtitle="This profile may no longer be available." />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title="Doctor profile" back />

      <Card>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Avatar name={name} uri={doctor.profile_photo_url ?? doctor.user?.avatar_url} size={72} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 21, letterSpacing: -0.3 }}>
              {name}
            </Text>
            <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium, fontSize: 14, marginTop: 2 }}>
              {doctor.specialization}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs }}>
              <Ionicons name="business-outline" size={13} color={colors.textMuted} />
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                {doctor.hospital_name ?? doctor.hospital?.name ?? 'Hospital not listed'}
                {doctor.hospital_city ? ` · ${doctor.hospital_city}` : ''}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg, flexWrap: 'wrap' }}>
          <Stat icon="star" label={`${Number(doctor.rating ?? 0).toFixed(1)} rating`} />
          <Stat icon="briefcase-outline" label={`${doctor.experience_years} years`} />
          <Stat icon="cash-outline" label={`$${Number(doctor.consultation_fee ?? 0).toFixed(0)} visit`} />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, flexWrap: 'wrap' }}>
          <AppButton title="Book appointment" icon="calendar-outline" onPress={() => setBooking(true)} />
          <AppButton title="Message" variant="outline" icon="chatbubble-ellipses-outline" onPress={openChat} />
        </View>
      </Card>

      {doctor.bio ? (
        <Card>
          <Text style={sectionTitle}>About</Text>
          <Text style={bodyText}>{doctor.bio}</Text>
        </Card>
      ) : null}

      <Card>
        <Text style={sectionTitle}>Consultation schedule</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {(doctor.consultation_days ?? []).length > 0 ? (
            (doctor.consultation_days ?? []).map((day) => <Badge key={day} label={day} tone="neutral" />)
          ) : (
            <Text style={bodyText}>Schedule available on request.</Text>
          )}
        </View>
        {doctor.consultation_time ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.md }}>
            <Ionicons name="alarm-outline" size={15} color={colors.textMuted} />
            <Text style={bodyText}>{doctor.consultation_time}</Text>
          </View>
        ) : null}
      </Card>

      <Card>
        <Text style={sectionTitle}>Credentials</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {(doctor.qualifications ?? []).length > 0 ? (
            (doctor.qualifications ?? []).map((item) => <Badge key={item} label={item} tone="info" />)
          ) : (
            <Text style={bodyText}>Credentials not listed.</Text>
          )}
        </View>
        {(doctor.languages ?? []).length > 0 ? (
          <View style={{ marginTop: spacing.md }}>
            <Text style={mutedLabel}>Languages</Text>
            <Text style={bodyText}>{(doctor.languages ?? []).join(', ')}</Text>
          </View>
        ) : null}
        {doctor.department ? (
          <View style={{ marginTop: spacing.md }}>
            <Text style={mutedLabel}>Department</Text>
            <Text style={bodyText}>{doctor.department}</Text>
          </View>
        ) : null}
      </Card>

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: '#BFDBFE' }}>
        <Text style={{ color: colors.primaryDark, fontFamily: typography.headingSemiBold, fontSize: 14 }}>
          Before your visit
        </Text>
        <Text style={{ color: colors.primaryDark, fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18, marginTop: 2 }}>
          Bring a list of medicines, allergies and previous reports. For emergencies, contact local emergency services
          instead of booking online.
        </Text>
      </Card>

      <AppModal
        visible={booking}
        title="Book appointment"
        subtitle={`${name} · ${doctor.specialization}`}
        onClose={() => setBooking(false)}
        footer={
          <AppButton
            title="Request appointment"
            onPress={() => bookingMutation.mutate()}
            loading={bookingMutation.isPending}
            disabled={!selectedSlot}
            fullWidth
          />
        }
      >
        <Text style={label}>Choose a date</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {Array.from({ length: 14 }).map((_, index) => {
            const date = addDays(new Date(), index + 1);
            const value = format(date, 'yyyy-MM-dd');
            return (
              <Chip
                key={value}
                label={format(date, 'EEE d')}
                selected={selectedDate === value}
                onPress={() => {
                  setSelectedDate(value);
                  setSelectedSlot(null);
                }}
              />
            );
          })}
        </View>

        <Text style={[label, { marginTop: spacing.md }]}>Available times</Text>
        {slots.isLoading ? (
          <Text style={bodyText}>Loading available times…</Text>
        ) : availableSlots.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {availableSlots.map((slot) => (
              <Chip
                key={slot.starts_at}
                label={slot.label}
                selected={selectedSlot === slot.starts_at}
                onPress={() => setSelectedSlot(slot.starts_at)}
              />
            ))}
          </View>
        ) : (
          <Text style={bodyText}>No open slots on this day. Try another date.</Text>
        )}

        <View style={{ marginTop: spacing.md }}>
          <AppInput
            label="Reason for visit (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            placeholder="Briefly describe your symptoms or concern."
          />
        </View>

        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11, lineHeight: 16 }}>
          Your request is sent to the doctor for confirmation. You will receive a notification when it is reviewed.
        </Text>
      </AppModal>
    </Screen>
  );
}

function Stat({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name={icon} size={15} color={colors.textMuted} />
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const sectionTitle = {
  color: colors.textPrimary,
  fontFamily: typography.headingSemiBold,
  fontSize: 15,
  marginBottom: spacing.sm,
} as const;

const bodyText = {
  color: colors.textSecondary,
  fontFamily: typography.bodyRegular,
  fontSize: 13,
  lineHeight: 19,
} as const;

const mutedLabel = {
  color: colors.textMuted,
  fontFamily: typography.bodyMedium,
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 0.4,
  marginBottom: 2,
} as const;

const label = {
  color: colors.textPrimary,
  fontFamily: typography.bodyMedium,
  fontSize: 13,
  marginBottom: spacing.sm,
} as const;

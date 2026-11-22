import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { Chip } from '@components/ui/Chip';
import { ListRow } from '@components/ui/ListRow';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { useSignOut } from '@hooks/useAuthSession';
import {
  getDoctorByUserId,
  saveSchedule,
  setDoctorActive,
  updateDoctorProfile,
} from '@services/doctorService';
import { SPECIALIZATIONS } from '@constants/index';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { DoctorProfile } from '@app-types/domain';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function DoctorProfileScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const signOut = useSignOut();
  const [profileOpen, setProfileOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const [edit, setEdit] = useState({
    specialization: '',
    experienceYears: '0',
    consultationFee: '0',
    department: '',
    qualifications: '',
    languages: '',
    bio: '',
    profilePhotoUrl: '',
  });
  const [schedule, setSchedule] = useState({ days: [] as string[], time: '09:00-13:00', slotMinutes: '30' });

  const query = useQuery({
    queryKey: ['doctor-self', user?.id],
    enabled: !!user?.id,
    queryFn: () => getDoctorByUserId(user!.id),
  });

  const doctor = query.data;

  const openProfile = () => {
    if (!doctor) return;
    setEdit({
      specialization: doctor.specialization ?? '',
      experienceYears: String(doctor.experience_years ?? 0),
      consultationFee: String(doctor.consultation_fee ?? 0),
      department: doctor.department ?? '',
      qualifications: (doctor.qualifications ?? []).join(', '),
      languages: (doctor.languages ?? []).join(', '),
      bio: doctor.bio ?? '',
      profilePhotoUrl: doctor.profile_photo_url ?? '',
    });
    setProfileOpen(true);
  };

  const openSchedule = () => {
    if (!doctor) return;
    setSchedule({
      days: doctor.consultation_days ?? [],
      time: doctor.consultation_time ?? '09:00-13:00',
      slotMinutes: String(doctor.schedule?.slot_minutes ?? 30),
    });
    setScheduleOpen(true);
  };

  const profileMutation = useMutation({
    mutationFn: async () => {
      if (!doctor) throw new Error('Doctor profile not found.');
      await updateDoctorProfile(doctor.id, {
        specialization: edit.specialization,
        experience_years: Number(edit.experienceYears) || 0,
        consultation_fee: Number(edit.consultationFee) || 0,
        department: edit.department.trim() || null,
        qualifications: edit.qualifications.split(',').map((item) => item.trim()).filter(Boolean),
        languages: edit.languages.split(',').map((item) => item.trim()).filter(Boolean),
        bio: edit.bio.trim() || null,
        profile_photo_url: edit.profilePhotoUrl.trim() || null,
      });
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Profile updated', message: 'Patients will see your latest details.' });
      setProfileOpen(false);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not save profile', message: error?.message ?? 'Try again.' }),
  });

  const scheduleMutation = useMutation({
    mutationFn: async () => {
      if (!doctor) throw new Error('Doctor profile not found.');
      if (schedule.days.length === 0) throw new Error('Select at least one consultation day.');
      await saveSchedule(doctor.id, {
        consultation_days: schedule.days,
        consultation_time: schedule.time,
        slot_minutes: Number(schedule.slotMinutes) || 30,
      });
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Schedule updated', message: 'New bookings will use this schedule.' });
      setScheduleOpen(false);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not update schedule', message: error?.message ?? 'Try again.' }),
  });

  const activeMutation = useMutation({
    mutationFn: async (nextActive: boolean) => {
      if (!doctor) throw new Error('Doctor profile not found.');
      await setDoctorActive(doctor.id, nextActive);
    },
    onSuccess: (_, nextActive) => {
      showToast({
        type: 'success',
        title: nextActive ? 'Bookings resumed' : 'Bookings paused',
        message: nextActive ? 'Patients can book with you again.' : 'Your profile is hidden from new bookings.',
      });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not update status', message: error?.message ?? 'Try again.' }),
  });

  if (query.isLoading) {
    return (
      <Screen>
        <Skeleton height={40} />
        <Skeleton height={160} />
        <Skeleton height={120} />
      </Screen>
    );
  }

  if (!doctor) {
    return (
      <Screen>
        <ScreenHeader title="Profile" subtitle="Your practice profile." />
        <Card>
          <EmptyState
            icon="medkit-outline"
            title="Doctor profile not found"
            subtitle="Your doctor record has not been created. Contact an administrator to finish onboarding."
            actionLabel="Contact support"
            onAction={() => router.push('/support' as never)}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader title="Profile" subtitle="Your public practice profile and availability." />

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={doctor.doctor_name ?? user?.full_name} uri={doctor.profile_photo_url ?? user?.avatar_url} size={64} tone="secondary" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 20 }}>
              {doctor.doctor_name ?? user?.full_name}
            </Text>
            <Text numberOfLines={1} style={{ color: colors.secondaryDark, fontFamily: typography.bodyMedium, fontSize: 13, marginTop: 1 }}>
              {doctor.specialization}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
              <Ionicons name="business-outline" size={13} color={colors.textMuted} />
              <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                {doctor.hospital_name ?? 'Hospital not listed'}
              </Text>
            </View>
          </View>
          <Badge label={doctor.is_active === false ? 'Paused' : 'Active'} tone={doctor.is_active === false ? 'warning' : 'success'} />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, flexWrap: 'wrap' }}>
          <AppButton title="Edit profile" variant="outline" size="sm" icon="create-outline" onPress={openProfile} />
          <AppButton title="Edit schedule" variant="subtle" size="sm" icon="time-outline" onPress={openSchedule} />
          <AppButton
            title={doctor.is_active === false ? 'Resume bookings' : 'Pause bookings'}
            variant={doctor.is_active === false ? 'primary' : 'ghost'}
            size="sm"
            icon={doctor.is_active === false ? 'play-outline' : 'pause-outline'}
            onPress={() => activeMutation.mutate(doctor.is_active === false)}
            loading={activeMutation.isPending}
          />
        </View>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Stat label="Rating" value={`${Number(doctor.rating ?? 0).toFixed(1)} / 5`} icon="star-outline" />
        <Stat label="Reviews" value={String(doctor.review_count ?? 0)} icon="chatbox-ellipses-outline" />
        <Stat label="Experience" value={`${doctor.experience_years} yrs`} icon="briefcase-outline" />
        <Stat label="Fee" value={`$${Number(doctor.consultation_fee ?? 0).toFixed(0)}`} icon="cash-outline" />
      </View>

      <Card>
        <Text style={sectionTitle}>Consultation schedule</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {(doctor.consultation_days ?? []).length > 0 ? (
            (doctor.consultation_days ?? []).map((day) => <Badge key={day} label={day} tone="neutral" />)
          ) : (
            <Text style={bodyText}>No schedule set. Add consultation days so patients can book.</Text>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.md }}>
          <Ionicons name="alarm-outline" size={15} color={colors.textMuted} />
          <Text style={bodyText}>
            {doctor.consultation_time ?? 'Not set'} · {doctor.schedule?.slot_minutes ?? 30} minute slots
          </Text>
        </View>
      </Card>

      {doctor.bio ? (
        <Card>
          <Text style={sectionTitle}>Professional bio</Text>
          <Text style={bodyText}>{doctor.bio}</Text>
        </Card>
      ) : null}

      <Card>
        <Text style={sectionTitle}>Credentials</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {(doctor.qualifications ?? []).length > 0 ? (
            (doctor.qualifications ?? []).map((item) => <Badge key={item} label={item} tone="info" />)
          ) : (
            <Text style={bodyText}>No qualifications listed yet.</Text>
          )}
        </View>
        {(doctor.languages ?? []).length > 0 ? (
          <Text style={[bodyText, { marginTop: spacing.md }]}>Languages: {(doctor.languages ?? []).join(', ')}</Text>
        ) : null}
      </Card>

      <Card padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListRow
            icon="time-outline"
            title="Manage availability"
            subtitle="Block dates or adjust your schedule"
            onPress={() => router.push('/doctor/availability' as never)}
          />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow
            icon="help-buoy-outline"
            title="Help & support"
            subtitle="Get help with your practice account"
            onPress={() => router.push('/support' as never)}
          />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow
            icon="notifications-outline"
            title="Notifications"
            subtitle="Appointment and message alerts"
            onPress={() => router.push('/doctor/notifications' as never)}
          />
        </View>
      </Card>

      <Card style={{ backgroundColor: colors.dangerSoft, borderColor: '#FECACA' }}>
        <Text style={{ color: '#991B1B', fontFamily: typography.headingSemiBold, fontSize: 14 }}>Sign out</Text>
        <Text style={{ color: '#991B1B', fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2, marginBottom: spacing.md }}>
          You will need your email and password to sign back in.
        </Text>
        <AppButton title="Sign out" variant="danger" size="sm" onPress={() => signOut.mutate()} loading={signOut.isPending} />
      </Card>

      <AppModal
        visible={profileOpen}
        title="Edit practice profile"
        subtitle="Patients see this information when choosing a doctor."
        onClose={() => setProfileOpen(false)}
        footer={<AppButton title="Save profile" onPress={() => profileMutation.mutate()} loading={profileMutation.isPending} fullWidth />}
      >
        <Text style={fieldLabel}>Specialization</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {SPECIALIZATIONS.map((item) => (
            <Chip key={item} label={item} selected={edit.specialization === item} onPress={() => setEdit((prev) => ({ ...prev, specialization: item }))} />
          ))}
        </View>
        <AppInput label="Years of experience" value={edit.experienceYears} onChangeText={(value) => setEdit((prev) => ({ ...prev, experienceYears: value }))} keyboardType="number-pad" />
        <AppInput label="Consultation fee" value={edit.consultationFee} onChangeText={(value) => setEdit((prev) => ({ ...prev, consultationFee: value }))} keyboardType="decimal-pad" />
        <AppInput label="Department" value={edit.department} onChangeText={(value) => setEdit((prev) => ({ ...prev, department: value }))} placeholder="Optional" />
        <AppInput label="Qualifications" value={edit.qualifications} onChangeText={(value) => setEdit((prev) => ({ ...prev, qualifications: value }))} placeholder="MBBS, FCPS — comma separated" />
        <AppInput label="Languages" value={edit.languages} onChangeText={(value) => setEdit((prev) => ({ ...prev, languages: value }))} placeholder="English, Urdu" />
        <AppInput label="Profile photo URL" value={edit.profilePhotoUrl} onChangeText={(value) => setEdit((prev) => ({ ...prev, profilePhotoUrl: value }))} placeholder="https://…" autoCapitalize="none" />
        <AppInput label="Professional bio" value={edit.bio} onChangeText={(value) => setEdit((prev) => ({ ...prev, bio: value }))} multiline numberOfLines={4} />
      </AppModal>

      <AppModal
        visible={scheduleOpen}
        title="Consultation schedule"
        subtitle="Patients can only book within these hours."
        onClose={() => setScheduleOpen(false)}
        footer={<AppButton title="Save schedule" onPress={() => scheduleMutation.mutate()} loading={scheduleMutation.isPending} fullWidth />}
      >
        <Text style={fieldLabel}>Consultation days</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {DAYS.map((day) => (
            <Chip
              key={day}
              label={day.slice(0, 3)}
              selected={schedule.days.includes(day)}
              onPress={() =>
                setSchedule((prev) => ({
                  ...prev,
                  days: prev.days.includes(day) ? prev.days.filter((item) => item !== day) : [...prev.days, day],
                }))
              }
            />
          ))}
        </View>
        <AppInput
          label="Consultation hours"
          value={schedule.time}
          onChangeText={(value) => setSchedule((prev) => ({ ...prev, time: value }))}
          placeholder="09:00-13:00"
          hint="Use a range such as 09:00-13:00 or 9:00 AM - 1:00 PM."
        />
        <AppInput
          label="Slot length (minutes)"
          value={schedule.slotMinutes}
          onChangeText={(value) => setSchedule((prev) => ({ ...prev, slotMinutes: value }))}
          keyboardType="number-pad"
        />
      </AppModal>
    </Screen>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <Card style={{ flex: 1, minWidth: 140 }}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 18, marginTop: spacing.sm }}>{value}</Text>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>{label}</Text>
    </Card>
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

const fieldLabel = {
  color: colors.textPrimary,
  fontFamily: typography.bodyMedium,
  fontSize: 13,
  marginBottom: spacing.sm,
} as const;

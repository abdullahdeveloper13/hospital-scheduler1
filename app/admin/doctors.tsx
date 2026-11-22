import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { Chip } from '@components/ui/Chip';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { createDoctorAccount, listAdminDoctors } from '@services/adminService';
import { setDoctorActive } from '@services/doctorService';
import { SPECIALIZATIONS } from '@constants/index';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { DoctorProfile } from '@app-types/domain';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const emptyDoctor = {
  fullName: '',
  email: '',
  password: '',
  specialization: '',
  experienceYears: '5',
  consultationFee: '50',
  hospitalName: '',
  hospitalCity: '',
  qualifications: '',
  languages: 'English',
  department: '',
  bio: '',
  consultationDays: ['Monday', 'Wednesday', 'Friday'] as string[],
  consultationTime: '09:00-13:00',
  slotMinutes: '30',
};

export default function AdminDoctorsScreen() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyDoctor);

  const query = useQuery({ queryKey: ['admin-doctors'], queryFn: listAdminDoctors });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const data = query.data ?? [];
    if (!term) return data;
    return data.filter(
      (doctor) =>
        (doctor.doctor_name ?? '').toLowerCase().includes(term) ||
        (doctor.specialization ?? '').toLowerCase().includes(term) ||
        (doctor.hospital_name ?? '').toLowerCase().includes(term)
    );
  }, [query.data, search]);

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!form.fullName.trim() || !form.email.trim() || form.password.length < 6) {
        throw new Error('Full name, email and a password of at least 6 characters are required.');
      }
      if (!form.specialization || !form.hospitalName.trim()) {
        throw new Error('Specialization and hospital name are required.');
      }
      if (form.consultationDays.length === 0) {
        throw new Error('Select at least one consultation day.');
      }
      await createDoctorAccount({
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        specialization: form.specialization,
        experienceYears: Number(form.experienceYears) || 0,
        hospitalName: form.hospitalName.trim(),
        hospitalCity: form.hospitalCity.trim() || undefined,
        qualifications: form.qualifications.split(',').map((item) => item.trim()).filter(Boolean),
        consultationFee: Number(form.consultationFee) || 0,
        consultationDays: form.consultationDays,
        consultationTime: form.consultationTime.trim(),
        bio: form.bio.trim() || undefined,
        languages: form.languages.split(',').map((item) => item.trim()).filter(Boolean),
        department: form.department.trim() || undefined,
        slotMinutes: Number(form.slotMinutes) || 30,
      });
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Doctor created', message: 'The doctor can sign in with the temporary password.' });
      setCreateOpen(false);
      setForm(emptyDoctor);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not create doctor', message: error?.message ?? 'Try again.' }),
  });

  const activeMutation = useMutation({
    mutationFn: ({ doctor, active }: { doctor: DoctorProfile; active: boolean }) => setDoctorActive(doctor.id, active),
    onSuccess: (_, { active }) => {
      showToast({ type: 'success', title: active ? 'Doctor activated' : 'Doctor paused', message: active ? 'Patients can book again.' : 'Doctor is hidden from booking.' });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not update doctor', message: error?.message ?? 'Try again.' }),
  });

  const confirmToggle = (doctor: DoctorProfile) => {
    const nextActive = doctor.is_active === false;
    Alert.alert(
      nextActive ? 'Activate doctor?' : 'Pause doctor?',
      nextActive ? 'The doctor will appear in patient search and accept bookings.' : 'The doctor will be hidden from new bookings. Existing appointments remain.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: nextActive ? 'Activate' : 'Pause', style: nextActive ? 'default' : 'destructive', onPress: () => activeMutation.mutate({ doctor, active: nextActive }) },
      ]
    );
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Doctors"
        subtitle="Onboard doctors and manage their visibility."
        right={<AppButton title="Add doctor" size="sm" icon="add" onPress={() => setCreateOpen(true)} />}
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search doctors, specialization or hospital" />

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading doctors…' : `${filtered.length} doctor${filtered.length === 1 ? '' : 's'}`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={110} />
          <Skeleton height={110} />
        </View>
      ) : filtered.length > 0 ? (
        <View style={{ gap: 8 }}>
          {filtered.map((doctor) => (
            <Card key={doctor.id}>
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <Avatar name={doctor.doctor_name ?? doctor.user?.full_name} uri={doctor.profile_photo_url ?? doctor.user?.avatar_url} size={48} tone="secondary" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>
                      {doctor.doctor_name ?? doctor.user?.full_name ?? 'Doctor'}
                    </Text>
                    <Badge label={doctor.is_active === false ? 'Paused' : 'Active'} tone={doctor.is_active === false ? 'warning' : 'success'} size="sm" />
                  </View>
                  <Text numberOfLines={1} style={{ color: colors.secondaryDark, fontFamily: typography.bodyMedium, fontSize: 12, marginTop: 1 }}>
                    {doctor.specialization}
                    {doctor.department ? ` · ${doctor.department}` : ''}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                    <Ionicons name="business-outline" size={13} color={colors.textMuted} />
                    <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
                      {doctor.hospital_name ?? 'Hospital not listed'}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, flexWrap: 'wrap' }}>
                    <Metric icon="star-outline" label={`${Number(doctor.rating ?? 0).toFixed(1)} rating`} />
                    <Metric icon="briefcase-outline" label={`${doctor.experience_years} yrs`} />
                    <Metric icon="cash-outline" label={`$${Number(doctor.consultation_fee ?? 0).toFixed(0)}`} />
                  </View>
                  <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
                    <AppButton
                      title={doctor.is_active === false ? 'Activate' : 'Pause'}
                      variant={doctor.is_active === false ? 'outline' : 'ghost'}
                      size="sm"
                      onPress={() => confirmToggle(doctor)}
                      loading={activeMutation.isPending}
                    />
                    <AppButton
                      title="Schedule"
                      variant="outline"
                      size="sm"
                      icon="time-outline"
                      onPress={() => showToast({ type: 'info', title: 'Schedule', message: `${(doctor.consultation_days ?? []).join(', ') || 'No days'} · ${doctor.consultation_time ?? 'No hours'}` })}
                    />
                  </View>
                </View>
              </View>
            </Card>
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState icon="medkit-outline" title="No doctors found" subtitle="Add a doctor to start accepting appointments." />
        </Card>
      )}

      <AppModal
        visible={createOpen}
        title="Add doctor"
        subtitle="Creates a doctor account, profile and consultation schedule."
        onClose={() => setCreateOpen(false)}
        footer={<AppButton title="Create doctor" onPress={() => createMutation.mutate()} loading={createMutation.isPending} fullWidth />}
      >
        <AppInput label="Full name" value={form.fullName} onChangeText={(value) => setForm((prev) => ({ ...prev, fullName: value }))} required />
        <AppInput label="Email" value={form.email} onChangeText={(value) => setForm((prev) => ({ ...prev, email: value }))} keyboardType="email-address" autoCapitalize="none" required />
        <AppInput label="Temporary password" value={form.password} onChangeText={(value) => setForm((prev) => ({ ...prev, password: value }))} secureTextEntry required hint="At least 6 characters. Share it securely." />
        <Text style={fieldLabel}>Specialization</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {SPECIALIZATIONS.map((item) => (
            <Chip key={item} label={item} selected={form.specialization === item} onPress={() => setForm((prev) => ({ ...prev, specialization: item }))} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppInput label="Experience (years)" value={form.experienceYears} onChangeText={(value) => setForm((prev) => ({ ...prev, experienceYears: value }))} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput label="Fee" value={form.consultationFee} onChangeText={(value) => setForm((prev) => ({ ...prev, consultationFee: value }))} keyboardType="decimal-pad" />
          </View>
        </View>
        <AppInput label="Hospital name" value={form.hospitalName} onChangeText={(value) => setForm((prev) => ({ ...prev, hospitalName: value }))} required />
        <AppInput label="Hospital city" value={form.hospitalCity} onChangeText={(value) => setForm((prev) => ({ ...prev, hospitalCity: value }))} placeholder="Optional" />
        <AppInput label="Department" value={form.department} onChangeText={(value) => setForm((prev) => ({ ...prev, department: value }))} placeholder="Optional" />
        <AppInput label="Qualifications" value={form.qualifications} onChangeText={(value) => setForm((prev) => ({ ...prev, qualifications: value }))} placeholder="MBBS, FCPS — comma separated" />
        <AppInput label="Languages" value={form.languages} onChangeText={(value) => setForm((prev) => ({ ...prev, languages: value }))} placeholder="English, Urdu" />
        <AppInput label="Professional bio" value={form.bio} onChangeText={(value) => setForm((prev) => ({ ...prev, bio: value }))} multiline numberOfLines={3} />
        <Text style={fieldLabel}>Consultation days</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {DAYS.map((day) => (
            <Chip
              key={day}
              label={day.slice(0, 3)}
              selected={form.consultationDays.includes(day)}
              onPress={() =>
                setForm((prev) => ({
                  ...prev,
                  consultationDays: prev.consultationDays.includes(day)
                    ? prev.consultationDays.filter((item) => item !== day)
                    : [...prev.consultationDays, day],
                }))
              }
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppInput label="Hours" value={form.consultationTime} onChangeText={(value) => setForm((prev) => ({ ...prev, consultationTime: value }))} placeholder="09:00-13:00" />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput label="Slot minutes" value={form.slotMinutes} onChangeText={(value) => setForm((prev) => ({ ...prev, slotMinutes: value }))} keyboardType="number-pad" />
          </View>
        </View>
      </AppModal>
    </Screen>
  );
}

function Metric({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <Ionicons name={icon} size={12} color={colors.textMuted} />
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11 }}>{label}</Text>
    </View>
  );
}

const fieldLabel = {
  color: colors.textPrimary,
  fontFamily: typography.bodyMedium,
  fontSize: 13,
  marginBottom: spacing.sm,
} as const;

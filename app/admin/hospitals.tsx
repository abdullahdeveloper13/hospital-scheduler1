import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { Chip } from '@components/ui/Chip';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { createHospital, deleteHospital, listHospitals, updateHospital } from '@services/hospitalService';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { Hospital } from '@app-types/domain';

const emptyForm = {
  name: '',
  address: '',
  city: '',
  phone: '',
  email: '',
  operatingHours: '',
  description: '',
  facilities: '',
  departments: '',
  specialties: '',
  isPublished: true,
};

export default function AdminHospitalsScreen() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Hospital | null>(null);
  const [form, setForm] = useState(emptyForm);

  const query = useQuery({ queryKey: ['admin-hospitals'], queryFn: () => listHospitals({ includeUnpublished: true }) });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const data = query.data ?? [];
    if (!term) return data;
    return data.filter(
      (hospital) =>
        hospital.name.toLowerCase().includes(term) ||
        hospital.city.toLowerCase().includes(term) ||
        hospital.address.toLowerCase().includes(term)
    );
  }, [query.data, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (hospital: Hospital) => {
    setEditing(hospital);
    setForm({
      name: hospital.name,
      address: hospital.address,
      city: hospital.city,
      phone: hospital.phone ?? '',
      email: hospital.email ?? '',
      operatingHours: hospital.operating_hours ?? '',
      description: hospital.description ?? '',
      facilities: (hospital.facilities ?? []).join(', '),
      departments: (hospital.departments ?? []).join(', '),
      specialties: (hospital.specialties ?? []).join(', '),
      isPublished: hospital.is_published !== false,
    });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.name.trim() || !form.address.trim() || !form.city.trim()) {
        throw new Error('Name, address and city are required.');
      }
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        operating_hours: form.operatingHours.trim() || null,
        description: form.description.trim() || null,
        facilities: form.facilities.split(',').map((item) => item.trim()).filter(Boolean),
        departments: form.departments.split(',').map((item) => item.trim()).filter(Boolean),
        specialties: form.specialties.split(',').map((item) => item.trim()).filter(Boolean),
        is_published: form.isPublished,
      };
      if (editing) {
        await updateHospital(editing.id, payload);
      } else {
        await createHospital(payload);
      }
    },
    onSuccess: () => {
      showToast({ type: 'success', title: editing ? 'Hospital updated' : 'Hospital added', message: 'The hospital directory is up to date.' });
      setModalOpen(false);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not save hospital', message: error?.message ?? 'Try again.' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteHospital(id),
    onSuccess: () => {
      showToast({ type: 'success', title: 'Hospital removed', message: 'The hospital was deleted from the directory.' });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not delete hospital', message: error?.message ?? 'It may have doctors linked to it.' }),
  });

  const confirmDelete = (hospital: Hospital) => {
    Alert.alert('Delete hospital?', `${hospital.name} will be removed. Doctors linked to it may need reassignment.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(hospital.id) },
    ]);
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Hospitals"
        subtitle="Maintain the hospital directory used by patients."
        right={<AppButton title="Add hospital" size="sm" icon="add" onPress={openCreate} />}
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search hospitals by name, city or address" />

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading hospitals…' : `${filtered.length} hospital${filtered.length === 1 ? '' : 's'}`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={110} />
          <Skeleton height={110} />
        </View>
      ) : filtered.length > 0 ? (
        <View style={{ gap: 8 }}>
          {filtered.map((hospital) => (
            <Card key={hospital.id}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: radius.md,
                    backgroundColor: colors.secondarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="business-outline" size={21} color={colors.secondaryDark} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>
                      {hospital.name}
                    </Text>
                    <Badge label={hospital.is_published === false ? 'Draft' : 'Published'} tone={hospital.is_published === false ? 'warning' : 'success'} size="sm" />
                  </View>
                  <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2 }}>
                    {hospital.address}, {hospital.city}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, flexWrap: 'wrap' }}>
                    <Metric icon="medkit-outline" label={`${hospital.doctor_count ?? 0} doctors`} />
                    {hospital.phone ? <Metric icon="call-outline" label={hospital.phone} /> : null}
                    {hospital.operating_hours ? <Metric icon="time-outline" label={hospital.operating_hours} /> : null}
                  </View>
                  <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
                    <AppButton title="Edit" variant="outline" size="sm" icon="create-outline" onPress={() => openEdit(hospital)} />
                    <AppButton title="Delete" variant="ghost" size="sm" onPress={() => confirmDelete(hospital)} loading={deleteMutation.isPending} />
                  </View>
                </View>
              </View>
            </Card>
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState icon="business-outline" title="No hospitals found" subtitle="Add the first hospital to the directory." />
        </Card>
      )}

      <AppModal
        visible={modalOpen}
        title={editing ? 'Edit hospital' : 'Add hospital'}
        subtitle="Accurate details help patients find the right care."
        onClose={() => setModalOpen(false)}
        footer={<AppButton title={editing ? 'Save changes' : 'Add hospital'} onPress={() => saveMutation.mutate()} loading={saveMutation.isPending} fullWidth />}
      >
        <AppInput label="Hospital name" value={form.name} onChangeText={(value) => setForm((prev) => ({ ...prev, name: value }))} required />
        <AppInput label="Street address" value={form.address} onChangeText={(value) => setForm((prev) => ({ ...prev, address: value }))} required />
        <AppInput label="City" value={form.city} onChangeText={(value) => setForm((prev) => ({ ...prev, city: value }))} required />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <AppInput label="Phone" value={form.phone} onChangeText={(value) => setForm((prev) => ({ ...prev, phone: value }))} keyboardType="phone-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <AppInput label="Email" value={form.email} onChangeText={(value) => setForm((prev) => ({ ...prev, email: value }))} keyboardType="email-address" autoCapitalize="none" />
          </View>
        </View>
        <AppInput label="Operating hours" value={form.operatingHours} onChangeText={(value) => setForm((prev) => ({ ...prev, operatingHours: value }))} placeholder="24/7 or 08:00-20:00" />
        <AppInput label="Departments" value={form.departments} onChangeText={(value) => setForm((prev) => ({ ...prev, departments: value }))} placeholder="Cardiology, Neurology — comma separated" />
        <AppInput label="Facilities" value={form.facilities} onChangeText={(value) => setForm((prev) => ({ ...prev, facilities: value }))} placeholder="Emergency, ICU, Pharmacy — comma separated" />
        <AppInput label="Specialties" value={form.specialties} onChangeText={(value) => setForm((prev) => ({ ...prev, specialties: value }))} placeholder="Cardiology, Pediatrics — comma separated" />
        <AppInput label="Description" value={form.description} onChangeText={(value) => setForm((prev) => ({ ...prev, description: value }))} multiline numberOfLines={3} />
        <Text style={fieldLabel}>Visibility</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Chip label="Published" selected={form.isPublished} onPress={() => setForm((prev) => ({ ...prev, isPublished: true }))} />
          <Chip label="Draft" selected={!form.isPublished} onPress={() => setForm((prev) => ({ ...prev, isPublished: false }))} />
        </View>
      </AppModal>
    </Screen>
  );
}

function Metric({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <Ionicons name={icon} size={12} color={colors.textMuted} />
      <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11 }}>{label}</Text>
    </View>
  );
}

const fieldLabel = {
  color: colors.textPrimary,
  fontFamily: typography.bodyMedium,
  fontSize: 13,
  marginBottom: spacing.sm,
} as const;

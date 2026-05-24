import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { DataTable, TableText } from '@components/ui/DataTable';
import { useToast } from '@components/ui/Toast';
import { getDoctors, sendDoctorRequest } from '@services/healthcareService';
import { useSessionStore } from '@store/useSessionStore';
import type { DoctorProfile } from '@app-types/domain';
import { colors, spacing, typography } from '@constants/theme';

export default function DoctorsTab() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);
  const [question, setQuestion] = useState('');

  const doctors = useQuery({ queryKey: ['doctors'], queryFn: getDoctors });
  const requestMutation = useMutation({
    mutationFn: sendDoctorRequest,
    onSuccess: async () => {
      setSelectedDoctor(null);
      setQuestion('');
      await queryClient.invalidateQueries({ queryKey: ['requests'] });
      showToast({ type: 'success', title: 'Request sent', message: 'The doctor has been notified.' });
    },
    onError: (error: Error) => showToast({ type: 'error', title: 'Request failed', message: error.message }),
  });

  return (
    <DashboardLayout title={user?.role === 'admin' || user?.role === 'superadmin' ? 'Manage doctors' : 'Doctors'}>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, marginBottom: spacing.lg }}>
        Browse doctors by specialization and contact them with your problem.
      </Text>
      <DataTable
        data={doctors.data ?? []}
        emptyText={doctors.isLoading ? 'Loading doctors...' : 'No doctors found.'}
        columns={[
          { key: 'name', title: 'Name', width: 170, render: (doctor) => <TableText>{doctor.doctor_name ?? 'Doctor'}</TableText> },
          { key: 'specialization', title: 'Specialization', width: 170, render: (doctor) => <TableText>{doctor.specialization}</TableText> },
          { key: 'experience', title: 'Experience', width: 130, render: (doctor) => <TableText>{doctor.experience_years} years</TableText> },
          { key: 'hospital', title: 'Hospital', width: 180, render: (doctor) => <TableText>{doctor.hospital_name}</TableText> },
          { key: 'rating', title: 'Rating', width: 100, render: (doctor) => <TableText>{Number(doctor.rating).toFixed(1)}</TableText> },
          { key: 'fees', title: 'Fees', width: 110, render: (doctor) => <TableText>{doctor.consultation_fee}</TableText> },
          {
            key: 'contact',
            title: 'Contact',
            width: 150,
            render: (doctor) =>
              user?.role === 'patient' ? (
                <AppButton title="Contact" onPress={() => setSelectedDoctor(doctor)} />
              ) : (
                <TableText muted>Managed</TableText>
              ),
          },
        ]}
      />

      <AppModal visible={!!selectedDoctor} title="Send request" onClose={() => setSelectedDoctor(null)}>
        <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, marginBottom: spacing.sm }}>
          {selectedDoctor?.doctor_name} · {selectedDoctor?.specialization}
        </Text>
        <AppInput label="Describe your problem" value={question} onChangeText={setQuestion} multiline numberOfLines={5} />
        <AppButton
          title="Send Request"
          loading={requestMutation.isPending}
          disabled={!question.trim() || !user?.id || !selectedDoctor?.id}
          onPress={() => requestMutation.mutate({ userId: user!.id, doctorId: selectedDoctor!.id, question })}
        />
      </AppModal>
    </DashboardLayout>
  );
}

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { DataTable, TableText } from '@components/ui/DataTable';
import { useToast } from '@components/ui/Toast';
import { answerDoctorRequest, getRequestsForDoctor, getRequestsForUser, rateDoctorRequest } from '@services/healthcareService';
import { useSessionStore } from '@store/useSessionStore';
import type { DoctorRequest } from '@app-types/domain';
import { colors, spacing, typography } from '@constants/theme';

export default function RequestsTab() {
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [selected, setSelected] = useState<DoctorRequest | null>(null);
  const [answer, setAnswer] = useState('');

  const requests = useQuery({
    queryKey: ['requests', user?.id, user?.role],
    enabled: !!user?.id,
    queryFn: () => (user?.role === 'doctor' ? getRequestsForDoctor(user.id) : getRequestsForUser(user!.id)),
  });

  const answerMutation = useMutation({
    mutationFn: answerDoctorRequest,
    onSuccess: async () => {
      setSelected(null);
      setAnswer('');
      await queryClient.invalidateQueries({ queryKey: ['requests'] });
      showToast({ type: 'success', title: 'Answer sent', message: 'The user has been notified.' });
    },
    onError: (error: Error) => showToast({ type: 'error', title: 'Answer failed', message: error.message }),
  });

  const ratingMutation = useMutation({
    mutationFn: rateDoctorRequest,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['requests'] });
      await queryClient.invalidateQueries({ queryKey: ['doctors'] });
      showToast({ type: 'success', title: 'Rating saved', message: 'Doctor rating was updated.' });
    },
    onError: (error: Error) => showToast({ type: 'error', title: 'Rating failed', message: error.message }),
  });

  const isDoctor = user?.role === 'doctor';

  return (
    <DashboardLayout title={isDoctor ? 'User Requests' : 'Sent Requests'}>
      <DataTable
        data={requests.data ?? []}
        emptyText={requests.isLoading ? 'Loading requests...' : 'No requests found.'}
        columns={[
          {
            key: 'person',
            title: isDoctor ? 'User' : 'Doctor',
            width: 170,
            render: (request) => (
              <TableText>
                {isDoctor ? request.users?.full_name ?? 'User' : request.doctors?.doctor_name ?? 'Doctor'}
              </TableText>
            ),
          },
          { key: 'question', title: 'Question', width: 260, render: (request) => <TableText>{request.question}</TableText> },
          {
            key: 'status',
            title: 'Status',
            width: 130,
            render: (request) => (
              <Pressable onPress={() => request.status === 'answered' || isDoctor ? setSelected(request) : undefined}>
                <Text style={{ color: request.status === 'answered' ? colors.success : colors.primary, fontFamily: typography.bodyMedium }}>
                  {request.status}
                </Text>
              </Pressable>
            ),
          },
          { key: 'date', title: 'Created', width: 180, render: (request) => <TableText muted>{new Date(request.created_at).toLocaleString()}</TableText> },
        ]}
      />

      <AppModal visible={!!selected} title={isDoctor ? 'Answer request' : 'Doctor response'} onClose={() => setSelected(null)}>
        <Text style={labelStyle}>User question</Text>
        <Text style={bodyStyle}>{selected?.question}</Text>
        {isDoctor && selected?.status !== 'answered' ? (
          <>
            <AppInput label="Answer" value={answer} onChangeText={setAnswer} multiline numberOfLines={5} />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <AppButton title="Cancel" variant="ghost" onPress={() => setSelected(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  title="Send"
                  loading={answerMutation.isPending}
                  disabled={!answer.trim() || !user?.id || !selected?.id}
                  onPress={() => answerMutation.mutate({ requestId: selected!.id, doctorUserId: user!.id, answer })}
                />
              </View>
            </View>
          </>
        ) : (
          <>
            <Text style={labelStyle}>Doctor answer</Text>
            <Text style={bodyStyle}>{selected?.answer ?? 'No answer yet.'}</Text>
            {!isDoctor && selected?.status === 'answered' && (
              <View style={{ marginTop: spacing.lg }}>
                <Text style={labelStyle}>Rate this doctor</Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <Pressable
                      key={rating}
                      onPress={() => ratingMutation.mutate({ requestId: selected!.id, userId: user!.id, rating })}
                      style={{ padding: spacing.md, backgroundColor: '#EEF2FF', borderRadius: 8 }}
                    >
                      <Text style={{ color: colors.primary, fontFamily: typography.headingSemiBold }}>{rating}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </AppModal>
    </DashboardLayout>
  );
}

const labelStyle = { color: colors.textPrimary, fontFamily: typography.headingSemiBold, marginBottom: spacing.xs } as const;
const bodyStyle = { color: colors.textSecondary, fontFamily: typography.bodyRegular, marginBottom: spacing.lg } as const;

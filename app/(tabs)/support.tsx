import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { DataTable, TableText } from '@components/ui/DataTable';
import { useToast } from '@components/ui/Toast';
import { answerTicket, createTicket, getTickets } from '@services/healthcareService';
import { useSessionStore } from '@store/useSessionStore';
import type { HelpTicket } from '@app-types/domain';
import { colors, spacing, typography } from '@constants/theme';

export default function SupportTab() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isStaff = user?.role === 'admin' || user?.role === 'superadmin';
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<HelpTicket | null>(null);
  const [answer, setAnswer] = useState('');

  const tickets = useQuery({
    queryKey: ['tickets', user?.id, user?.role],
    enabled: !!user?.id,
    queryFn: () => getTickets(user!.role, user!.id),
  });

  const createMutation = useMutation({
    mutationFn: createTicket,
    onSuccess: async () => {
      setSubject('');
      setMessage('');
      await queryClient.invalidateQueries({ queryKey: ['tickets'] });
      showToast({ type: 'success', title: 'Ticket created', message: 'Support has been notified.' });
    },
    onError: (error: Error) => showToast({ type: 'error', title: 'Ticket failed', message: error.message }),
  });

  const answerMutation = useMutation({
    mutationFn: answerTicket,
    onSuccess: async () => {
      setSelected(null);
      setAnswer('');
      await queryClient.invalidateQueries({ queryKey: ['tickets'] });
      showToast({ type: 'success', title: 'Ticket answered', message: 'The requester has been notified.' });
    },
    onError: (error: Error) => showToast({ type: 'error', title: 'Answer failed', message: error.message }),
  });

  return (
    <DashboardLayout title="Help & Support">
      {!isStaff && (
        <View style={{ marginBottom: spacing.xl }}>
          <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 20, marginBottom: spacing.md }}>
            Create support ticket
          </Text>
          <AppInput label="Subject" value={subject} onChangeText={setSubject} />
          <AppInput label="Message" value={message} onChangeText={setMessage} multiline numberOfLines={5} />
          <AppButton
            title="Submit Ticket"
            loading={createMutation.isPending}
            disabled={!subject.trim() || !message.trim() || !user?.id}
            onPress={() => createMutation.mutate({ userId: user!.id, subject, message })}
          />
        </View>
      )}

      <DataTable
        data={tickets.data ?? []}
        emptyText={tickets.isLoading ? 'Loading tickets...' : 'No tickets found.'}
        columns={[
          { key: 'subject', title: 'Subject', width: 220, render: (ticket) => <TableText>{ticket.subject}</TableText> },
          { key: 'status', title: 'Status', width: 120, render: (ticket) => <TableText>{ticket.status}</TableText> },
          { key: 'message', title: 'Message', width: 260, render: (ticket) => <TableText>{ticket.message}</TableText> },
          {
            key: 'action',
            title: 'Action',
            width: 160,
            render: (ticket) =>
              isStaff ? <AppButton title="Answer" onPress={() => setSelected(ticket)} /> : <TableText>{ticket.answer ?? 'Waiting'}</TableText>,
          },
        ]}
      />

      <AppModal visible={!!selected} title="Answer support ticket" onClose={() => setSelected(null)}>
        <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold }}>{selected?.subject}</Text>
        <Text style={{ color: colors.textSecondary, marginVertical: spacing.md }}>{selected?.message}</Text>
        <AppInput label="Answer" value={answer} onChangeText={setAnswer} multiline numberOfLines={5} />
        <AppButton
          title="Send Answer"
          loading={answerMutation.isPending}
          disabled={!answer.trim() || !selected?.id || !user?.id}
          onPress={() => answerMutation.mutate({ ticketId: selected!.id, adminId: user!.id, answer, close: true })}
        />
      </AppModal>
    </DashboardLayout>
  );
}

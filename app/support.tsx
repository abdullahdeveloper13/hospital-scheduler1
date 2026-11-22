import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { answerTicket, createTicket, listTickets, type HelpTicket } from '@services/supportService';
import { isAdminRole } from '@utils/navigation';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function SupportScreen() {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const admin = isAdminRole(user?.role);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ subject: '', message: '' });
  const [selected, setSelected] = useState<HelpTicket | null>(null);
  const [answer, setAnswer] = useState('');

  const query = useQuery({
    queryKey: ['support-tickets', user?.id, user?.role],
    enabled: !!user?.id,
    queryFn: () => listTickets(user!.id, user!.role),
  });

  const tickets = query.data ?? [];

  const openCreate = () => {
    setForm({ subject: '', message: '' });
    setCreateOpen(true);
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('You must be signed in.');
      if (!form.subject.trim() || !form.message.trim()) throw new Error('Add a subject and describe your question.');
      await createTicket({ userId: user.id, subject: form.subject, message: form.message });
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Request sent', message: 'Our team will reply as soon as possible.' });
      setCreateOpen(false);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not send request', message: error?.message ?? 'Try again.' }),
  });

  const openTicket = (ticket: HelpTicket) => {
    setSelected(ticket);
    setAnswer(ticket.answer ?? '');
  };

  const answerMutation = useMutation({
    mutationFn: async (close: boolean) => {
      if (!selected || !user?.id) throw new Error('No ticket selected.');
      if (!answer.trim()) throw new Error('Write a reply before sending.');
      await answerTicket({ ticketId: selected.id, adminId: user.id, answer, close });
    },
    onSuccess: (_, close) => {
      showToast({ type: 'success', title: 'Reply sent', message: close ? 'The ticket is now closed.' : 'The user will see your reply.' });
      setSelected(null);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not send reply', message: error?.message ?? 'Try again.' }),
  });

  const openCount = useMemo(() => tickets.filter((ticket) => ticket.status === 'open').length, [tickets]);

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        back
        title="Help & support"
        subtitle={admin ? 'Answer questions from patients and doctors.' : 'Send a question to the care operations team.'}
        right={admin ? undefined : <AppButton title="New request" size="sm" icon="add" onPress={openCreate} />}
      />

      {admin ? (
        <Card style={{ backgroundColor: colors.primarySoft, borderColor: '#BFDBFE' }}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Ionicons name="information-circle-outline" size={20} color={colors.primaryDark} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.primaryDark, fontFamily: typography.headingSemiBold, fontSize: 14 }}>
                {openCount} open request{openCount === 1 ? '' : 's'}
              </Text>
              <Text style={{ color: colors.primaryDark, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2 }}>
                Reply with clear next steps and close the ticket once resolved.
              </Text>
            </View>
          </View>
        </Card>
      ) : (
        <Card>
          <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>Before you write</Text>
          <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, lineHeight: 19, marginTop: spacing.sm }}>
            For a medical emergency, call your local emergency number immediately. This support channel is for account, booking and technical questions only.
          </Text>
        </Card>
      )}

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={110} />
          <Skeleton height={110} />
        </View>
      ) : tickets.length > 0 ? (
        <View style={{ gap: 8 }}>
          {tickets.map((ticket) => (
            <Card key={ticket.id} onPress={admin ? () => openTicket(ticket) : undefined}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: radius.full,
                    backgroundColor: ticket.status === 'open' ? colors.warningSoft : ticket.status === 'answered' ? colors.primarySoft : colors.surfaceMuted,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons
                    name={ticket.status === 'open' ? 'mail-unread-outline' : ticket.status === 'answered' ? 'chatbubble-ellipses-outline' : 'checkmark-done-outline'}
                    size={17}
                    color={ticket.status === 'open' ? '#B45309' : ticket.status === 'answered' ? colors.primary : colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 14 }}>
                      {ticket.subject}
                    </Text>
                    <Badge
                      label={ticket.status}
                      tone={ticket.status === 'open' ? 'warning' : ticket.status === 'answered' ? 'info' : 'neutral'}
                      size="sm"
                    />
                  </View>
                  {admin ? (
                    <Text numberOfLines={1} style={{ color: colors.secondaryDark, fontFamily: typography.bodyMedium, fontSize: 11, marginTop: 2 }}>
                      {ticketUserName(ticket)} · {ticketUserRole(ticket)}
                    </Text>
                  ) : null}
                  <Text numberOfLines={2} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18, marginTop: spacing.sm }}>
                    {ticket.message}
                  </Text>
                  {ticket.answer ? (
                    <View style={{ backgroundColor: colors.surfaceMuted, borderRadius: radius.sm, padding: spacing.sm, marginTop: spacing.sm }}>
                      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18 }}>
                        Reply: {ticket.answer}
                      </Text>
                    </View>
                  ) : null}
                  <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 10, marginTop: spacing.sm }}>
                    {format(new Date(ticket.created_at), 'MMM d, yyyy · h:mm a')}
                    {admin ? ' · Tap to reply' : ''}
                  </Text>
                </View>
              </View>
            </Card>
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="help-buoy-outline"
            title={admin ? 'No support tickets' : 'No requests yet'}
            subtitle={admin ? 'User questions will appear here.' : 'Send a request if you need help with your account or bookings.'}
            actionLabel={admin ? undefined : 'New request'}
            onAction={admin ? undefined : openCreate}
          />
        </Card>
      )}

      <AppModal
        visible={createOpen}
        title="New support request"
        subtitle="Describe the issue and we will get back to you."
        onClose={() => setCreateOpen(false)}
        footer={<AppButton title="Send request" onPress={() => createMutation.mutate()} loading={createMutation.isPending} fullWidth />}
      >
        <AppInput label="Subject" value={form.subject} onChangeText={(value) => setForm((prev) => ({ ...prev, subject: value }))} required />
        <AppInput label="How can we help?" value={form.message} onChangeText={(value) => setForm((prev) => ({ ...prev, message: value }))} multiline numberOfLines={5} required />
      </AppModal>

      <AppModal
        visible={!!selected}
        title={selected?.subject ?? 'Support ticket'}
        subtitle={selected ? `${ticketUserName(selected)} · ${ticketUserRole(selected)}` : undefined}
        onClose={() => setSelected(null)}
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <AppButton title="Send reply" onPress={() => answerMutation.mutate(false)} loading={answerMutation.isPending} fullWidth />
            </View>
            <AppButton title="Reply & close" variant="outline" onPress={() => answerMutation.mutate(true)} loading={answerMutation.isPending} />
          </View>
        }
      >
        <View style={{ backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: spacing.md }}>
          <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, lineHeight: 19 }}>
            {selected?.message}
          </Text>
        </View>
        <AppInput label="Your reply" value={answer} onChangeText={setAnswer} multiline numberOfLines={4} placeholder="Explain the resolution or next steps…" />
      </AppModal>
    </Screen>
  );
}

function ticketUserName(ticket: HelpTicket) {
  const relation = Array.isArray(ticket.users) ? ticket.users[0] : ticket.users;
  return relation?.full_name ?? 'User';
}

function ticketUserRole(ticket: HelpTicket) {
  const relation = Array.isArray(ticket.users) ? ticket.users[0] : ticket.users;
  return relation?.role ?? 'user';
}

import React, { useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { ConversationRow } from '@components/cards/ConversationRow';
import { useSessionStore } from '@store/useSessionStore';
import { listConversations, subscribeToChatUpdates } from '@services/chatService';

export default function PatientMessagesScreen() {
  const user = useSessionStore((s) => s.user);

  const query = useQuery({
    queryKey: ['patient-conversations', user?.id],
    enabled: !!user?.id,
    queryFn: () => listConversations(user!.id, 'patient'),
  });

  useEffect(() => {
    if (!user?.id) return;
    return subscribeToChatUpdates(user.id, () => {
      query.refetch();
    });
  }, [user?.id]);

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Messages"
        subtitle="Talk to your care team without leaving the app."
      />

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={78} />
          <Skeleton height={78} />
          <Skeleton height={78} />
        </View>
      ) : query.data && query.data.length > 0 ? (
        <View style={{ gap: 8 }}>
          {query.data.map((chat) => (
            <ConversationRow
              key={chat.id}
              chat={chat}
              role="patient"
              onPress={() => router.push(`/patient/message/${chat.id}` as never)}
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="chatbubbles-outline"
            title="No conversations yet"
            subtitle="Open a doctor's profile and start a conversation about your care."
            actionLabel="Find a doctor"
            onAction={() => router.push('/patient/doctors' as never)}
          />
        </Card>
      )}
    </Screen>
  );
}

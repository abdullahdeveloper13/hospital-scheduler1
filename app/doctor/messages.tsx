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

export default function DoctorMessagesScreen() {
  const user = useSessionStore((s) => s.user);

  const query = useQuery({
    queryKey: ['doctor-conversations', user?.id],
    enabled: !!user?.id,
    queryFn: () => listConversations(user!.id, 'doctor'),
  });

  useEffect(() => {
    if (!user?.id) return;
    return subscribeToChatUpdates(user.id, () => {
      query.refetch();
    });
  }, [user?.id]);

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader title="Messages" subtitle="Patient conversations and follow-up questions." />

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={78} />
          <Skeleton height={78} />
        </View>
      ) : query.data && query.data.length > 0 ? (
        <View style={{ gap: 8 }}>
          {query.data.map((chat) => (
            <ConversationRow
              key={chat.id}
              chat={chat}
              role="doctor"
              onPress={() => router.push(`/doctor/message/${chat.id}` as never)}
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="chatbubbles-outline"
            title="No conversations yet"
            subtitle="When a patient messages you, the conversation will appear here."
          />
        </Card>
      )}
    </Screen>
  );
}

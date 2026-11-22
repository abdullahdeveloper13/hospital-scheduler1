import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@components/ui/Avatar';
import { useSessionStore } from '@store/useSessionStore';
import { useToast } from '@components/ui/Toast';
import { getChat, getMessages, markChatRead, sendMessage, subscribeToMessages } from '@services/chatService';
import { doctorDisplayName } from '@components/cards/DoctorCard';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { ChatMessage, UserRole } from '@app-types/domain';

export function ChatScreen({
  chatId,
  role,
  backHref,
}: {
  chatId: string;
  role: Extract<UserRole, 'patient' | 'doctor'>;
  backHref: string;
}) {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const scrollRef = useRef<ScrollView>(null);
  const [draft, setDraft] = useState('');

  const chatQuery = useQuery({
    queryKey: ['chat', chatId],
    enabled: !!chatId,
    queryFn: () => getChat(chatId),
  });

  const messagesQuery = useQuery({
    queryKey: ['messages', chatId],
    enabled: !!chatId,
    queryFn: () => getMessages(chatId),
    refetchInterval: 20_000,
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('You must be signed in.');
      if (!draft.trim()) throw new Error('Write a message first.');
      return sendMessage({ chatId, senderId: user.id, content: draft });
    },
    onSuccess: (message) => {
      setDraft('');
      queryClient.setQueryData<ChatMessage[]>(['messages', chatId], (current = []) =>
        current.some((item) => item.id === message.id) ? current : [...current, message]
      );
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Message not sent', message: error?.message ?? 'Try again.' }),
  });

  useEffect(() => {
    if (!user?.id) return;
    markChatRead(chatId, user.id).catch(() => undefined);
  }, [chatId, user?.id]);

  useEffect(() => {
    return subscribeToMessages(chatId, (message) => {
      queryClient.setQueryData<ChatMessage[]>(['messages', chatId], (current = []) =>
        current.some((item) => item.id === message.id) ? current : [...current, message]
      );
      if (user?.id && message.sender_id !== user.id) {
        markChatRead(chatId, user.id).catch(() => undefined);
      }
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    });
  }, [chatId, user?.id, queryClient]);

  const chat = chatQuery.data;
  const otherName =
    role === 'doctor' ? chat?.patient?.full_name ?? 'Patient' : doctorDisplayName(chat?.doctor);
  const otherAvatar =
    role === 'doctor'
      ? chat?.patient?.avatar_url
      : chat?.doctor?.profile_photo_url ?? chat?.doctor?.user?.avatar_url;
  const subtitle =
    role === 'doctor'
      ? chat?.doctor?.specialization ?? 'Patient conversation'
      : `${chat?.doctor?.specialization ?? 'Care team'}${chat?.doctor?.hospital_name ? ` · ${chat.doctor.hospital_name}` : ''}`;

  const messages = messagesQuery.data ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(backHref as never))} hitSlop={10}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Avatar name={otherName} uri={otherAvatar} size={38} tone={role === 'doctor' ? 'secondary' : 'primary'} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>
            {otherName}
          </Text>
          <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11 }}>
            {subtitle}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          keyboardShouldPersistTaps="handled"
        >
          {messagesQuery.isLoading ? (
            <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, textAlign: 'center' }}>
              Loading conversation…
            </Text>
          ) : messages.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
              <Ionicons name="chatbubbles-outline" size={34} color={colors.textMuted} />
              <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15, marginTop: spacing.sm }}>
                Start the conversation
              </Text>
              <Text
                style={{
                  color: colors.textSecondary,
                  fontFamily: typography.bodyRegular,
                  fontSize: 12,
                  textAlign: 'center',
                  marginTop: 4,
                  maxWidth: 280,
                  lineHeight: 18,
                }}
              >
                {role === 'doctor'
                  ? 'Answer questions about the visit and share practical next steps. Do not use chat for emergencies.'
                  : 'Share your symptoms or ask about your appointment. Do not send emergency information here.'}
              </Text>
            </View>
          ) : (
            messages.map((message, index) => {
              const mine = message.sender_id === user?.id;
              const previous = messages[index - 1];
              const showGap =
                previous && new Date(message.created_at).getTime() - new Date(previous.created_at).getTime() > 5 * 60_000;
              return (
                <View key={message.id} style={{ marginTop: showGap ? spacing.md : 0 }}>
                  <View style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
                    <View
                      style={{
                        maxWidth: '82%',
                        backgroundColor: mine ? colors.primary : colors.surface,
                        borderWidth: mine ? 0 : 1,
                        borderColor: colors.border,
                        borderRadius: radius.lg,
                        borderBottomRightRadius: mine ? radius.xs : radius.lg,
                        borderBottomLeftRadius: mine ? radius.lg : radius.xs,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
                      }}
                    >
                      <Text
                        style={{
                          color: mine ? colors.white : colors.textPrimary,
                          fontFamily: typography.bodyRegular,
                          fontSize: 14,
                          lineHeight: 20,
                        }}
                      >
                        {message.content}
                      </Text>
                    </View>
                    <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 9, marginTop: 3 }}>
                      {new Date(message.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message…"
            placeholderTextColor={colors.textMuted}
            multiline
            style={[
              {
                flex: 1,
                maxHeight: 110,
                minHeight: 42,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.lg,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                color: colors.textPrimary,
                fontFamily: typography.bodyRegular,
                fontSize: 14,
                backgroundColor: colors.background,
              },
              { outlineStyle: 'none' } as object,
            ]}
          />
          <Pressable
            onPress={() => sendMutation.mutate()}
            disabled={!draft.trim() || sendMutation.isPending}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              borderRadius: radius.full,
              backgroundColor: draft.trim() ? colors.primary : colors.surfaceStrong,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Ionicons name="send" size={19} color={draft.trim() ? colors.white : colors.textMuted} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

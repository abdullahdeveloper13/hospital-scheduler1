import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@components/ui/Avatar';
import { doctorDisplayName } from '@components/cards/DoctorCard';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { Chat, UserRole } from '@app-types/domain';

export function ConversationRow({
  chat,
  role,
  onPress,
}: {
  chat: Chat;
  role: UserRole;
  onPress: () => void;
}) {
  const otherName =
    role === 'doctor' ? chat.patient?.full_name ?? 'Patient' : doctorDisplayName(chat.doctor);
  const otherAvatar = role === 'doctor' ? chat.patient?.avatar_url : chat.doctor?.profile_photo_url ?? chat.doctor?.user?.avatar_url;
  const subtitle = role === 'doctor' ? chat.doctor?.specialization : chat.doctor?.specialization;
  const unread = chat.unread_count ?? 0;
  const last = chat.last_message;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: unread > 0 ? colors.primary : colors.border,
        backgroundColor: unread > 0 ? colors.primarySoft : colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Avatar name={otherName} uri={otherAvatar} size={46} tone={role === 'doctor' ? 'secondary' : 'primary'} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 14 }}>
            {otherName}
          </Text>
          {last?.created_at ? (
            <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 10 }}>
              {formatDistanceToNow(new Date(last.created_at), { addSuffix: false })}
            </Text>
          ) : null}
        </View>
        <Text numberOfLines={1} style={{ color: colors.secondaryDark, fontFamily: typography.bodyMedium, fontSize: 11, marginTop: 1 }}>
          {subtitle ?? 'Care team'}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            color: unread > 0 ? colors.textPrimary : colors.textSecondary,
            fontFamily: unread > 0 ? typography.bodyMedium : typography.bodyRegular,
            fontSize: 12,
            marginTop: 2,
          }}
        >
          {last?.content ?? 'No messages yet — say hello.'}
        </Text>
      </View>
      {unread > 0 ? (
        <View
          style={{
            minWidth: 20,
            height: 20,
            borderRadius: 10,
            paddingHorizontal: 5,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: colors.white, fontFamily: typography.bodyMedium, fontSize: 10 }}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

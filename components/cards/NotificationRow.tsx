import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { AppNotification } from '@app-types/domain';

function iconFor(type: string): keyof typeof Ionicons.glyphMap {
  if (type.includes('appointment')) return 'calendar-outline';
  if (type.includes('message') || type.includes('chat')) return 'chatbubble-ellipses-outline';
  if (type.includes('support')) return 'help-buoy-outline';
  return 'notifications-outline';
}

export function NotificationRow({
  notification,
  onPress,
}: {
  notification: AppNotification;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: notification.is_read ? colors.border : colors.primary,
        backgroundColor: notification.is_read ? colors.surface : colors.primarySoft,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: radius.md,
          backgroundColor: notification.is_read ? colors.surfaceMuted : colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons
          name={iconFor(notification.type)}
          size={19}
          color={notification.is_read ? colors.textSecondary : colors.primary}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 14 }}>
            {notification.title}
          </Text>
          {!notification.is_read ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
        </View>
        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2, lineHeight: 17 }}>
          {notification.body}
        </Text>
        <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 10, marginTop: 4 }}>
          {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
        </Text>
      </View>
    </Pressable>
  );
}

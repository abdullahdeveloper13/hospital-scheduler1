import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pressable, Text, View } from 'react-native';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { getNotifications, markNotificationRead } from '@services/healthcareService';
import { useSessionStore } from '@store/useSessionStore';
import { colors, radius, spacing, typography } from '@constants/theme';

export default function NotificationsTab() {
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();
  const notifications = useQuery({
    queryKey: ['notifications', user?.id],
    enabled: !!user?.id,
    queryFn: () => getNotifications(user!.id),
  });
  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
      await queryClient.invalidateQueries({ queryKey: ['unread-notifications'] });
    },
  });

  return (
    <DashboardLayout title="Notifications">
      <View style={{ gap: spacing.md }}>
        {(notifications.data ?? []).map((item) => (
          <Pressable
            key={item.id}
            onPress={() => markRead.mutate(item.id)}
            style={{
              backgroundColor: colors.card,
              borderRadius: radius.md,
              padding: spacing.lg,
              borderWidth: 1,
              borderColor: item.is_read ? '#E2E8F0' : '#FCA5A5',
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
              <Text style={{ flex: 1, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 16 }}>
                {item.title}
              </Text>
              {!item.is_read && <View style={{ width: 10, height: 10, borderRadius: 10, backgroundColor: colors.danger }} />}
            </View>
            <Text style={{ marginTop: spacing.xs, color: colors.textSecondary }}>{item.body}</Text>
            <Text style={{ marginTop: spacing.sm, color: colors.textSecondary, fontSize: 12 }}>
              {new Date(item.created_at).toLocaleString()}
            </Text>
          </Pressable>
        ))}
        {!notifications.isLoading && (notifications.data ?? []).length === 0 && (
          <Text style={{ color: colors.textSecondary }}>No notifications yet.</Text>
        )}
      </View>
    </DashboardLayout>
  );
}

import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { AppButton } from '@components/ui/AppButton';
import { Card } from '@components/ui/Card';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { NotificationRow } from '@components/cards/NotificationRow';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from '@services/notificationService';
import { colors, spacing, typography } from '@constants/theme';

export function NotificationsScreen({ appointmentHref }: { appointmentHref: string }) {
  const user = useSessionStore((s) => s.user);
  const { showToast } = useToast();

  const query = useQuery({
    queryKey: ['notifications', user?.id],
    enabled: !!user?.id,
    queryFn: () => listNotifications(user!.id),
  });

  const markAll = useMutation({
    mutationFn: async () => {
      if (!user?.id) return;
      await markAllNotificationsRead(user.id);
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'All caught up', message: 'All notifications marked as read.' });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not update', message: error?.message }),
  });

  const openNotification = async (id: string, type: string, isRead: boolean) => {
    if (!isRead) {
      await markNotificationRead(id).catch(() => undefined);
      query.refetch();
    }
    if (type.includes('appointment')) {
      router.push(appointmentHref as never);
    }
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Notifications"
        subtitle="Appointment updates, messages and care reminders."
        right={
          (query.data ?? []).some((item) => !item.is_read) ? (
            <AppButton
              title="Mark all read"
              variant="outline"
              size="sm"
              onPress={() => markAll.mutate()}
              loading={markAll.isPending}
            />
          ) : undefined
        }
      />

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={82} />
          <Skeleton height={82} />
          <Skeleton height={82} />
        </View>
      ) : query.data && query.data.length > 0 ? (
        <View style={{ gap: 8 }}>
          {query.data.map((notification) => (
            <NotificationRow
              key={notification.id}
              notification={notification}
              onPress={() => openNotification(notification.id, notification.type, notification.is_read)}
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="notifications-outline"
            title="No notifications"
            subtitle="Appointment updates and messages will appear here."
          />
        </Card>
      )}

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11, textAlign: 'center', marginTop: spacing.sm }}>
        Notifications refresh automatically while the app is open.
      </Text>
    </Screen>
  );
}

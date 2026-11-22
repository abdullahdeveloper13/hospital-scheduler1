import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { BrandLogo } from '@components/ui/BrandLogo';
import { Avatar } from '@components/ui/Avatar';
import { useSessionStore } from '@store/useSessionStore';
import { useSignOut } from '@hooks/useAuthSession';
import { getUnreadNotificationCount, subscribeToNotifications } from '@services/notificationService';
import { getUnreadMessageCount } from '@services/chatService';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { UserRole } from '@app-types/domain';

export interface ShellNavItem {
  key: string;
  label: string;
  href: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon?: keyof typeof Ionicons.glyphMap;
  match?: string[];
}

const WIDE_BREAKPOINT = 1024;

export function RoleShell({
  role,
  basePath,
  items,
  children,
}: {
  role: UserRole;
  basePath: string;
  items: ShellNavItem[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const user = useSessionStore((s) => s.user);
  const signOut = useSignOut();

  const unreadNotifications = useQuery({
    queryKey: ['unread-notifications', user?.id],
    enabled: !!user?.id,
    queryFn: () => getUnreadNotificationCount(user!.id),
    refetchInterval: 60_000,
  });

  const unreadMessages = useQuery({
    queryKey: ['unread-messages', user?.id, role],
    enabled: !!user?.id && (role === 'patient' || role === 'doctor'),
    queryFn: () => getUnreadMessageCount(user!.id, role),
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (!user?.id) return;
    return subscribeToNotifications(user.id, () => {
      unreadNotifications.refetch();
    });
  }, [user?.id]);

  const activeItem =
    items.find((item) =>
      (item.match ?? [item.href]).some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
    ) ?? items[0];

  const navigate = (href: string) => {
    router.push(href as never);
  };

  const isActive = (item: ShellNavItem) =>
    (item.match ?? [item.href]).some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  const messageBadge = unreadMessages.data ?? 0;

  const navList = (
    <View style={{ gap: 2 }}>
      {items.map((item) => {
        const active = isActive(item);
        return (
          <Pressable
            key={item.key}
            onPress={() => navigate(item.href)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.md,
              borderRadius: radius.md,
              backgroundColor: active ? colors.primarySoft : pressed ? colors.surfaceMuted : 'transparent',
            })}
          >
            <Ionicons
              name={active ? item.activeIcon ?? item.icon : item.icon}
              size={20}
              color={active ? colors.primaryDark : colors.textSecondary}
            />
            <Text
              style={{
                flex: 1,
                color: active ? colors.primaryDark : colors.textSecondary,
                fontFamily: active ? typography.bodyMedium : typography.bodyRegular,
                fontSize: 14,
              }}
            >
              {item.label}
            </Text>
            {item.key === 'messages' && messageBadge > 0 ? (
              <View
                style={{
                  minWidth: 20,
                  height: 20,
                  paddingHorizontal: 6,
                  borderRadius: 10,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: colors.white, fontFamily: typography.bodyMedium, fontSize: 10 }}>
                  {messageBadge > 9 ? '9+' : messageBadge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );

  const header = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: (wide ? 0 : insets.top) + spacing.sm,
        paddingBottom: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.background,
        minHeight: wide ? 66 : undefined,
      }}
    >
      {!wide ? <BrandLogo compact /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: wide ? 20 : 17 }}
        >
          {activeItem?.label ?? 'CareSlot'}
        </Text>
        <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11 }}>
          {user?.full_name ?? 'CareSlot'}
        </Text>
      </View>

      <Pressable
        onPress={() => navigate(`${basePath}/notifications`)}
        hitSlop={8}
        style={{
          width: 38,
          height: 38,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
        {(unreadNotifications.data ?? 0) > 0 ? (
          <View
            style={{
              position: 'absolute',
              right: 7,
              top: 7,
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: colors.danger,
            }}
          />
        ) : null}
      </Pressable>

      <Pressable
        onPress={() => navigate(role === 'admin' || role === 'superadmin' ? `${basePath}/settings` : `${basePath}/profile`)}
        hitSlop={8}
      >
        <Avatar name={user?.full_name} uri={user?.avatar_url} size={38} />
      </Pressable>
    </View>
  );

  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.background }}>
        <View
          style={{
            width: 252,
            borderRightWidth: 1,
            borderRightColor: colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: spacing.md,
            paddingTop: spacing.xl,
            paddingBottom: spacing.lg,
            justifyContent: 'space-between',
          }}
        >
          <View style={{ gap: spacing.xl }}>
            <View style={{ paddingHorizontal: spacing.sm }}>
              <BrandLogo />
            </View>
            {navList}
          </View>

          <View style={{ gap: spacing.sm }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                padding: spacing.sm,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceMuted,
              }}
            >
              <Avatar name={user?.full_name} uri={user?.avatar_url} size={34} tone="neutral" />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                  {user?.full_name}
                </Text>
                <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 11 }}>
                  {role === 'superadmin' ? 'Super admin' : role}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => signOut.mutate()}
              disabled={signOut.isPending}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                padding: spacing.sm,
                borderRadius: radius.md,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.textSecondary} />
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyMedium, fontSize: 13 }}>
                {signOut.isPending ? 'Signing out…' : 'Sign out'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          {header}
          <View style={{ flex: 1 }}>{children}</View>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <View style={{ flex: 1 }}>{children}</View>
      <View
        style={{
          flexDirection: 'row',
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
          paddingBottom: insets.bottom,
          paddingTop: spacing.xs,
        }}
      >
        {items.map((item) => {
          const active = isActive(item);
          return (
            <Pressable
              key={item.key}
              onPress={() => navigate(item.href)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xs, gap: 2 }}
            >
              <View>
                <Ionicons
                  name={active ? item.activeIcon ?? item.icon : item.icon}
                  size={21}
                  color={active ? colors.primary : colors.textSecondary}
                />
                {item.key === 'messages' && messageBadge > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      right: -7,
                      top: -3,
                      minWidth: 15,
                      height: 15,
                      borderRadius: 8,
                      paddingHorizontal: 3,
                      backgroundColor: colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: colors.white, fontFamily: typography.bodyMedium, fontSize: 9 }}>
                      {messageBadge > 9 ? '9+' : messageBadge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={{
                  color: active ? colors.primary : colors.textSecondary,
                  fontFamily: active ? typography.bodyMedium : typography.bodyRegular,
                  fontSize: 10,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

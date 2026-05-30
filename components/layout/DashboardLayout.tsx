import React, { useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { BrandLogo } from '@components/ui/BrandLogo';
import { AppModal } from '@components/ui/AppModal';
import { AppButton } from '@components/ui/AppButton';
import { getUnreadNotificationCount } from '@services/healthcareService';
import { useSignOut } from '@hooks/useAuthSession';
import { useSessionStore } from '@store/useSessionStore';
import { colors, radius, spacing, typography } from '@constants/theme';

export function DashboardLayout({ title, children }: { title?: string; children: React.ReactNode }) {
  const user = useSessionStore((s) => s.user);
  const signOut = useSignOut();
  const { width } = useWindowDimensions();
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarTranslateX = React.useRef(new Animated.Value(-260)).current;

  const unread = useQuery({
    queryKey: ['unread-notifications', user?.id],
    enabled: !!user?.id,
    queryFn: () => getUnreadNotificationCount(user!.id),
  });

  useEffect(() => {
    sidebarTranslateX.setValue(-260);
    setSidebarOpen(false);
  }, [sidebarTranslateX, width]);

  const toggleSidebar = () => {
    const next = !sidebarOpen;
    setSidebarOpen(next);
    Animated.timing(sidebarTranslateX, {
      toValue: next ? 0 : -260,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  const initial = (user?.full_name?.trim()?.[0] ?? user?.email?.[0] ?? 'U').toUpperCase();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, overflow: 'hidden' }}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 260,
            overflow: 'hidden',
            borderRightWidth: 1,
            borderRightColor: '#E2E8F0',
            backgroundColor: colors.card,
            zIndex: 20,
            transform: [{ translateX: sidebarTranslateX }],
            elevation: 6,
          }}
        >
          <View style={{ padding: spacing.lg, gap: spacing.md, paddingTop: spacing.xxl }}>
            <BrandLogo compact />
            {getSidebarLinks(user?.role).map((item, index) => (
              <Pressable
                key={`${item.label}-${index}`}
                onPress={() => {
                  router.push(item.href as any);
                  setSidebarOpen(false);
                  Animated.timing(sidebarTranslateX, {
                    toValue: -260,
                    duration: 220,
                    useNativeDriver: true,
                  }).start();
                }}
                style={({ pressed }) => ({
                  paddingVertical: spacing.md,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: pressed ? '#F1F5F9' : 'transparent',
                })}
              >
                <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 16 }}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {sidebarOpen ? (
          <Pressable
            onPress={toggleSidebar}
            style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.28)', zIndex: 10 }}
          />
        ) : null}

        <View style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <View
            style={{
              paddingTop: spacing.xxl + spacing.md,
              paddingHorizontal: spacing.lg,
              paddingBottom: spacing.md,
              backgroundColor: colors.background,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1, minWidth: 0 }}>
              <Pressable onPress={toggleSidebar} hitSlop={10}>
                <Ionicons name={sidebarOpen ? 'close' : 'menu'} size={30} color={colors.textSecondary} />
              </Pressable>
              {title ? (
                <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 30 }}>
                  {title}
                </Text>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Pressable onPress={() => router.push('/(tabs)/notifications' as any)} hitSlop={10}>
                <View>
                  <Ionicons name="notifications-outline" size={26} color={colors.textPrimary} />
                  {(unread.data ?? 0) > 0 && (
                    <View
                      style={{
                        position: 'absolute',
                        right: -1,
                        top: -1,
                        width: 9,
                        height: 9,
                        borderRadius: 9,
                        backgroundColor: colors.danger,
                      }}
                    />
                  )}
                </View>
              </Pressable>
              <Pressable
                onPress={() => setProfileOpen(true)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 38,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: '#FFFFFF', fontFamily: typography.headingSemiBold }}>{initial}</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, maxWidth: 1200, width: '100%', alignSelf: 'center' }}>
            {children}
          </ScrollView>
        </View>
      </View>

      <AppModal visible={profileOpen} title="Profile menu" onClose={() => setProfileOpen(false)}>
        <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 18 }}>
          {user?.full_name ?? 'User'}
        </Text>
        <Text style={{ color: colors.textSecondary, marginTop: spacing.xs }}>{user?.email}</Text>
        <Text style={{ color: colors.textSecondary, marginBottom: spacing.lg }}>Role: {user?.role}</Text>
        <AppButton title="Open Profile" onPress={() => { setProfileOpen(false); router.push('/(tabs)/profile' as any); }} />
        <View style={{ height: spacing.md }} />
        <AppButton title="Sign out" variant="secondary" loading={signOut.isPending} onPress={() => signOut.mutate()} />
      </AppModal>
    </View>
  );
}

function getSidebarLinks(role?: string) {
  if (role === 'superadmin') {
    return [
      { label: 'Users', href: '/(tabs)/admin' },
      { label: 'Manage doctors', href: '/(tabs)/doctors' },
      { label: 'Manage admins', href: '/(tabs)/admin' },
      { label: 'Activity logs', href: '/(tabs)/admin' },
      { label: 'Appointments', href: '/(tabs)/appointments' },
      { label: 'Payments', href: '/(tabs)/payments' },
      { label: 'Chat', href: '/(tabs)/chat' },
      { label: 'Support tickets', href: '/(tabs)/support' },
      { label: 'System management', href: '/(tabs)/admin' },
    ];
  }
  if (role === 'admin') {
    return [
      { label: 'Users', href: '/(tabs)/admin' },
      { label: 'Manage doctors', href: '/(tabs)/doctors' },
      { label: 'Activity logs', href: '/(tabs)/admin' },
      { label: 'Appointments', href: '/(tabs)/appointments' },
      { label: 'Payments', href: '/(tabs)/payments' },
      { label: 'Chat', href: '/(tabs)/chat' },
      { label: 'Support tickets', href: '/(tabs)/support' },
    ];
  }
  if (role === 'doctor') {
    return [
      { label: 'Profile', href: '/(tabs)/profile' },
      { label: 'Appointments', href: '/(tabs)/appointments' },
      { label: 'Chat', href: '/(tabs)/chat' },
      { label: 'Notifications', href: '/(tabs)/notifications' },
      { label: 'User Requests', href: '/(tabs)/requests' },
      { label: 'Help & Support', href: '/(tabs)/support' },
    ];
  }
  return [
    { label: 'Profile', href: '/(tabs)/profile' },
    { label: 'Doctors', href: '/(tabs)/doctors' },
    { label: 'Sent Requests', href: '/(tabs)/requests' },
    { label: 'Diseases', href: '/(tabs)/diseases' },
    { label: 'Appointments', href: '/(tabs)/appointments' },
    { label: 'Payments', href: '/(tabs)/payments' },
    { label: 'Chat', href: '/(tabs)/chat' },
    { label: 'Notifications', href: '/(tabs)/notifications' },
    { label: 'Help & Support', href: '/(tabs)/support' },
  ];
}

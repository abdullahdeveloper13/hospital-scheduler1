import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { ListRow } from '@components/ui/ListRow';
import { useSessionStore } from '@store/useSessionStore';
import { useSignOut } from '@hooks/useAuthSession';
import { displayRole } from '@utils/navigation';
import { colors, spacing, typography } from '@constants/theme';

export default function AdminMoreScreen() {
  const user = useSessionStore((s) => s.user);
  const signOut = useSignOut();

  return (
    <Screen>
      <ScreenHeader title="More" subtitle="Operations, support and account settings." />

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={user?.full_name} uri={user?.avatar_url} size={56} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 17 }}>
              {user?.full_name ?? 'Administrator'}
            </Text>
            <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
              {user?.email ?? 'No email on record'}
            </Text>
            <View style={{ marginTop: spacing.sm }}>
              <Badge label={displayRole(user?.role ?? 'admin')} tone="warning" />
            </View>
          </View>
        </View>
      </Card>

      <Card padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListRow icon="calendar-outline" title="All appointments" subtitle="Review and update every visit" onPress={() => router.push('/admin/appointments' as never)} />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow icon="pulse-outline" title="Activity log" subtitle="Audit trail of platform changes" onPress={() => router.push('/admin/activity' as never)} />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow icon="notifications-outline" title="Notifications" subtitle="Platform alerts and reminders" onPress={() => router.push('/admin/notifications' as never)} />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow icon="help-buoy-outline" title="Support tickets" subtitle="Answer questions from patients and doctors" onPress={() => router.push('/support' as never)} />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow icon="settings-outline" title="Account settings" subtitle="Profile, security and app details" onPress={() => router.push('/admin/settings' as never)} />
        </View>
      </Card>

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: '#BFDBFE' }}>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.primaryDark} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.primaryDark, fontFamily: typography.headingSemiBold, fontSize: 14 }}>Admin responsibilities</Text>
            <Text style={{ color: colors.primaryDark, fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18, marginTop: 2 }}>
              Only make changes you can verify. Medical content must be reviewed against WHO, NHS or CDC guidance before publishing.
            </Text>
          </View>
        </View>
      </Card>

      <Card style={{ backgroundColor: colors.dangerSoft, borderColor: '#FECACA' }}>
        <Text style={{ color: '#991B1B', fontFamily: typography.headingSemiBold, fontSize: 14 }}>Sign out</Text>
        <Text style={{ color: '#991B1B', fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2, marginBottom: spacing.md }}>
          End your admin session on this device.
        </Text>
        <AppButton title="Sign out" variant="danger" size="sm" onPress={() => signOut.mutate()} loading={signOut.isPending} />
      </Card>
    </Screen>
  );
}

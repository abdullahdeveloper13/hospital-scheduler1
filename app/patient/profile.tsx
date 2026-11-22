import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { ListRow } from '@components/ui/ListRow';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { useSignOut, useUpdateProfile } from '@hooks/useAuthSession';
import { colors, radius, spacing, typography } from '@constants/theme';
import { displayRole } from '@utils/navigation';

export default function PatientProfileScreen() {
  const user = useSessionStore((s) => s.user);
  const signOut = useSignOut();
  const updateProfile = useUpdateProfile();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');

  const openEdit = () => {
    setFullName(user?.full_name ?? '');
    setPhone(user?.phone ?? '');
    setEditing(true);
  };

  const save = async () => {
    try {
      if (fullName.trim().length < 2) throw new Error('Enter your full name.');
      await updateProfile.mutateAsync({ fullName, phone });
      setEditing(false);
      showToast({ type: 'success', title: 'Profile updated', message: 'Your details have been saved.' });
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not save profile', message: error?.message ?? 'Try again.' });
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Profile" subtitle="Your account, preferences and support." />

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={user?.full_name} uri={user?.avatar_url} size={64} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 20 }}>
              {user?.full_name ?? 'Patient'}
            </Text>
            <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, marginTop: 2 }}>
              {user?.email ?? 'No email on file'}
            </Text>
            <View
              style={{
                alignSelf: 'flex-start',
                marginTop: spacing.sm,
                backgroundColor: colors.primarySoft,
                paddingHorizontal: spacing.sm,
                paddingVertical: 3,
                borderRadius: radius.full,
              }}
            >
              <Text style={{ color: colors.primaryDark, fontFamily: typography.bodyMedium, fontSize: 11 }}>
                {displayRole(user?.role)}
              </Text>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
          <AppButton title="Edit profile" variant="outline" size="sm" icon="create-outline" onPress={openEdit} />
          <AppButton
            title="Notifications"
            variant="subtle"
            size="sm"
            icon="notifications-outline"
            onPress={() => router.push('/patient/notifications' as never)}
          />
        </View>
      </Card>

      <Card>
        <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15, marginBottom: spacing.sm }}>
          Account details
        </Text>
        <Detail label="Phone" value={user?.phone || 'Not provided'} />
        <Detail label="Member since" value={user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'} />
        <Detail label="Last sign in" value={user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : '—'} />
      </Card>

      <Card padded={false}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListRow
            icon="help-buoy-outline"
            title="Help & support"
            subtitle="Ask a question or report a problem"
            onPress={() => router.push('/support' as never)}
          />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow
            icon="shield-checkmark-outline"
            title="Privacy & security"
            subtitle="Your health information is kept private"
            onPress={() => router.push('/support' as never)}
          />
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <ListRow
            icon="calendar-outline"
            title="My appointments"
            subtitle="View and manage your visits"
            onPress={() => router.push('/patient/appointments' as never)}
          />
        </View>
      </Card>

      <Card style={{ backgroundColor: colors.dangerSoft, borderColor: '#FECACA' }}>
        <Text style={{ color: '#991B1B', fontFamily: typography.headingSemiBold, fontSize: 14 }}>Sign out</Text>
        <Text style={{ color: '#991B1B', fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 2, marginBottom: spacing.md }}>
          You will need your email and password to sign back in.
        </Text>
        <AppButton
          title={signOut.isPending ? 'Signing out…' : 'Sign out'}
          variant="danger"
          size="sm"
          onPress={() => signOut.mutate()}
          loading={signOut.isPending}
        />
      </Card>

      <AppModal
        visible={editing}
        title="Edit profile"
        subtitle="Keep your contact details up to date."
        onClose={() => setEditing(false)}
        footer={<AppButton title="Save changes" onPress={save} loading={updateProfile.isPending} fullWidth />}
      >
        <AppInput label="Full name" value={fullName} onChangeText={setFullName} leftIcon="person-outline" />
        <AppInput
          label="Phone number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          leftIcon="call-outline"
          placeholder="Optional"
        />
        <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
          Email changes require contacting support for security.
        </Text>
      </AppModal>
    </Screen>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.sm }}>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 13, flex: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Chip } from '@components/ui/Chip';
import { Card } from '@components/ui/Card';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import { useSessionStore } from '@store/useSessionStore';
import { createAdminAccount, createPatientAccount, listUsers, setUserActive, updateUserByAdmin } from '@services/adminService';
import { displayRole } from '@utils/navigation';
import { colors, radius, spacing, typography } from '@constants/theme';
import type { AppUser, UserRole } from '@app-types/domain';

const ROLE_FILTERS: { key: UserRole | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'patient', label: 'Patients' },
  { key: 'doctor', label: 'Doctors' },
  { key: 'admin', label: 'Admins' },
];

export default function AdminUsersScreen() {
  const currentUser = useSessionStore((s) => s.user);
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<UserRole | 'all'>('all');
  const [selected, setSelected] = useState<AppUser | null>(null);
  const [edit, setEdit] = useState({ fullName: '', phone: '' });
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({ fullName: '', email: '', password: '', role: 'patient' as 'patient' | 'admin' });
  const canCreateAdmin = currentUser?.role === 'superadmin';

  const query = useQuery({
    queryKey: ['admin-users', role, search],
    queryFn: () => listUsers({ role: role === 'all' ? undefined : role, search }),
  });

  const openUser = (user: AppUser) => {
    setSelected(user);
    setEdit({ fullName: user.full_name, phone: user.phone ?? '' });
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error('No user selected.');
      await updateUserByAdmin(selected.id, { fullName: edit.fullName, phone: edit.phone || null });
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'User updated', message: 'Profile details saved.' });
      setSelected(null);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not update user', message: error?.message ?? 'Try again.' }),
  });

  const activeMutation = useMutation({
    mutationFn: async ({ user, active }: { user: AppUser; active: boolean }) => setUserActive(user.id, active),
    onSuccess: (_, { active }) => {
      showToast({ type: 'success', title: active ? 'Account activated' : 'Account deactivated', message: active ? 'The user can sign in again.' : 'The user is blocked from signing in.' });
      setSelected(null);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not change status', message: error?.message ?? 'Try again.' }),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!newUser.fullName.trim() || !newUser.email.trim() || newUser.password.length < 6) {
        throw new Error('Full name, email and a password of at least 6 characters are required.');
      }
      if (newUser.role === 'admin') {
        if (!canCreateAdmin) throw new Error('Only a super administrator can create administrator accounts.');
        await createAdminAccount({ email: newUser.email.trim(), password: newUser.password, fullName: newUser.fullName.trim() });
      } else {
        await createPatientAccount({ email: newUser.email.trim(), password: newUser.password, fullName: newUser.fullName.trim() });
      }
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Account created', message: 'The new user can now sign in.' });
      setCreateOpen(false);
      setNewUser({ fullName: '', email: '', password: '', role: 'patient' });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not create account', message: error?.message ?? 'Try again.' }),
  });

  const confirmToggle = (user: AppUser, active: boolean) => {
    Alert.alert(
      active ? 'Activate account?' : 'Deactivate account?',
      active ? `${user.full_name} will be able to sign in again.` : `${user.full_name} will be signed out and blocked from signing in.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: active ? 'Activate' : 'Deactivate', style: active ? 'default' : 'destructive', onPress: () => activeMutation.mutate({ user, active }) },
      ]
    );
  };

  const data = query.data ?? [];

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Users"
        subtitle="Manage patients, doctors and administrators."
        right={<AppButton title="Add user" size="sm" icon="add" onPress={() => setCreateOpen(true)} />}
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search by name, email or phone" />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {ROLE_FILTERS.map((item) => (
          <Chip key={item.key} label={item.label} selected={role === item.key} onPress={() => setRole(item.key)} />
        ))}
      </View>

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading users…' : `${data.length} account${data.length === 1 ? '' : 's'}`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={76} />
          <Skeleton height={76} />
          <Skeleton height={76} />
        </View>
      ) : data.length > 0 ? (
        <Card padded={false}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            {data.map((user, index) => (
              <View key={user.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
                  <Avatar name={user.full_name} uri={user.avatar_url} size={42} tone={user.role === 'doctor' ? 'secondary' : 'primary'} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium, fontSize: 14, flexShrink: 1 }}>
                        {user.full_name}
                      </Text>
                      {user.is_active === false ? <Badge label="Inactive" tone="danger" size="sm" /> : null}
                    </View>
                    <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                      {user.email ?? 'No email'} · {displayRole(user.role)}
                    </Text>
                    {user.created_at ? (
                      <Text style={{ color: colors.textMuted, fontFamily: typography.bodyRegular, fontSize: 10, marginTop: 1 }}>
                        Joined {format(new Date(user.created_at), 'MMM d, yyyy')}
                      </Text>
                    ) : null}
                  </View>
                  <AppButton title="Manage" variant="ghost" size="sm" onPress={() => openUser(user)} />
                </View>
                {index < data.length - 1 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
              </View>
            ))}
          </View>
        </Card>
      ) : (
        <Card>
          <EmptyState icon="people-outline" title="No accounts found" subtitle="Try a different role filter or search term." />
        </Card>
      )}

      <AppModal
        visible={!!selected}
        title={selected?.full_name ?? 'User'}
        subtitle={selected ? `${displayRole(selected.role)} · ${selected.email ?? 'No email'}` : undefined}
        onClose={() => setSelected(null)}
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <AppButton title="Save changes" onPress={() => updateMutation.mutate()} loading={updateMutation.isPending} fullWidth />
            </View>
            {selected && selected.id !== currentUser?.id ? (
              <AppButton
                title={selected.is_active === false ? 'Activate' : 'Deactivate'}
                variant={selected.is_active === false ? 'outline' : 'danger'}
                onPress={() => confirmToggle(selected, selected.is_active === false)}
                loading={activeMutation.isPending}
              />
            ) : null}
          </View>
        }
      >
        <AppInput label="Full name" value={edit.fullName} onChangeText={(value) => setEdit((prev) => ({ ...prev, fullName: value }))} />
        <AppInput label="Phone" value={edit.phone} onChangeText={(value) => setEdit((prev) => ({ ...prev, phone: value }))} keyboardType="phone-pad" placeholder="Optional" />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Badge label={selected ? displayRole(selected.role) : ''} tone="info" />
          <Badge label={selected?.is_active === false ? 'Inactive' : 'Active'} tone={selected?.is_active === false ? 'danger' : 'success'} />
        </View>
      </AppModal>

      <AppModal
        visible={createOpen}
        title="Create account"
        subtitle={canCreateAdmin ? 'Create patient or administrator accounts. Use doctor onboarding for doctors.' : 'Create patient accounts here. Only a super administrator can add administrators.'}
        onClose={() => setCreateOpen(false)}
        footer={<AppButton title="Create account" onPress={() => createMutation.mutate()} loading={createMutation.isPending} fullWidth />}
      >
        <Text style={fieldLabel}>Account type</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          <Chip label="Patient" selected={newUser.role === 'patient'} onPress={() => setNewUser((prev) => ({ ...prev, role: 'patient' }))} />
          {canCreateAdmin ? (
            <Chip label="Administrator" selected={newUser.role === 'admin'} onPress={() => setNewUser((prev) => ({ ...prev, role: 'admin' }))} />
          ) : null}
        </View>
        <AppInput label="Full name" value={newUser.fullName} onChangeText={(value) => setNewUser((prev) => ({ ...prev, fullName: value }))} />
        <AppInput label="Email" value={newUser.email} onChangeText={(value) => setNewUser((prev) => ({ ...prev, email: value }))} keyboardType="email-address" autoCapitalize="none" />
        <AppInput label="Temporary password" value={newUser.password} onChangeText={(value) => setNewUser((prev) => ({ ...prev, password: value }))} secureTextEntry hint="At least 6 characters. Share it securely and ask the user to change it." />
      </AppModal>
    </Screen>
  );
}

const fieldLabel = {
  color: colors.textPrimary,
  fontFamily: typography.bodyMedium,
  fontSize: 13,
  marginBottom: spacing.sm,
} as const;

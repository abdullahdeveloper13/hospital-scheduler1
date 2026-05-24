import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollView, Text, View } from 'react-native';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { BrandLogo } from '@components/ui/BrandLogo';
import { EmptyState } from '@components/ui/EmptyState';
import { useToast } from '@components/ui/Toast';
import { getAdminDashboard, createAdmin } from '@services/supabaseAdminService';
import { useSessionStore } from '@store/useSessionStore';
import { colors, radius, spacing, typography } from '@constants/theme';

const adminSchema = z.object({
  fullName: z.string().min(2, 'Enter the admin name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters').regex(/[A-Z]/, 'Use at least one uppercase letter'),
});

type AdminForm = z.infer<typeof adminSchema>;

export default function AdminTab() {
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const isSuperadmin = user?.role === 'superadmin';
  const isAdmin = user?.role === 'admin' || isSuperadmin;

  const { control, handleSubmit, reset, formState } = useForm<AdminForm>({
    resolver: zodResolver(adminSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const dashboard = useQuery({
    queryKey: ['admin-dashboard', user?.role],
    enabled: isAdmin,
    queryFn: () => getAdminDashboard(user!.role),
  });

  const createMutation = useMutation({
    mutationFn: createAdmin,
    onSuccess: async () => {
      reset();
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      showToast({ type: 'success', title: 'Admin created', message: 'The new admin can now sign in.' });
    },
    onError: (error: Error) => {
      showToast({ type: 'error', title: 'Create admin failed', message: error.message });
    },
  });

  const onCreateAdmin = handleSubmit((values) => createMutation.mutate(values));

  if (!isAdmin) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ flexGrow: 1 }}>
        <EmptyState title="Admin access only" subtitle="Sign in as an admin or superadmin to view this dashboard." />
      </ScrollView>
    );
  }

  const users = dashboard.data?.users ?? [];
  const activities = dashboard.data?.activities ?? [];
  const sessionActivities = activities.filter((activity) => activity.action === 'signed_in' || activity.action === 'signed_out');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <BrandLogo compact />
          <Text style={{ marginTop: spacing.md, fontFamily: typography.headingSemiBold, fontSize: 28, color: colors.textPrimary }}>
            Admin dashboard
          </Text>
          <Text style={{ marginTop: spacing.xs, color: colors.textSecondary, fontFamily: typography.bodyRegular }}>
            {isSuperadmin ? 'Superadmin view: admins and users' : 'Admin view: users only'}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl }}>
        <Metric label="Users" value={users.length} />
        <Metric label="Recent activity" value={activities.length} />
      </View>

      {isSuperadmin && (
        <View style={panelStyle}>
          <Text style={sectionTitleStyle}>Create admin</Text>
          <Controller
            control={control}
            name="fullName"
            render={({ field }) => (
              <AppInput label="Full Name" value={field.value} onChangeText={field.onChange} error={formState.errors.fullName?.message} />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <AppInput
                label="Email"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="email-address"
                error={formState.errors.email?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <AppInput
                label="Password"
                value={field.value}
                onChangeText={field.onChange}
                secureTextEntry
                error={formState.errors.password?.message}
              />
            )}
          />
          <AppButton title="Create Admin" onPress={onCreateAdmin} loading={createMutation.isPending} />
        </View>
      )}

      <View style={panelStyle}>
        <Text style={sectionTitleStyle}>Signed in users</Text>
        {dashboard.isLoading ? (
          <Text style={mutedStyle}>Loading users...</Text>
        ) : users.length === 0 ? (
          <Text style={mutedStyle}>No users found.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ minWidth: 720 }}>
              <TableHeader columns={['Name', 'Email', 'Role', 'Signed up', 'Last sign in']} />
              {users.map((item) => (
                <TableRow
                  key={item.id}
                  columns={[
                    item.full_name,
                    item.email,
                    item.role,
                    formatDate(item.created_at),
                    formatDate(item.last_sign_in_at),
                  ]}
                />
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      <View style={panelStyle}>
        <Text style={sectionTitleStyle}>Sign in and sign out log</Text>
        {sessionActivities.length === 0 ? (
          <Text style={mutedStyle}>No sign in or sign out activity yet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ minWidth: 576 }}>
              <TableHeader columns={['User', 'Email', 'Action', 'Time']} />
              {sessionActivities.map((activity) => {
                const actor = Array.isArray(activity.users) ? activity.users[0] : activity.users;
                return (
                  <TableRow
                    key={activity.id}
                    columns={[
                      actor?.full_name ?? 'Unknown user',
                      actor?.email ?? '-',
                      activity.action === 'signed_in' ? 'Signed in' : 'Signed out',
                      formatDate(activity.created_at),
                    ]}
                  />
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>

      <View style={panelStyle}>
        <Text style={sectionTitleStyle}>Recent activity</Text>
        {activities.map((activity) => {
          const actor = Array.isArray(activity.users) ? activity.users[0] : activity.users;
          return (
            <View key={activity.id} style={{ paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
              <Text style={{ color: colors.textPrimary, fontFamily: typography.bodyMedium }}>
                {actor?.full_name ?? 'Unknown user'} {activity.action.replace('_', ' ')}
              </Text>
              <Text style={mutedStyle}>
                {actor?.email ?? 'No email'} · {formatDate(activity.created_at)}
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: '#E2E8F0' }}>
      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular }}>{label}</Text>
      <Text style={{ marginTop: spacing.sm, color: colors.textPrimary, fontFamily: typography.headingBold, fontSize: 28 }}>
        {value}
      </Text>
    </View>
  );
}

function TableHeader({ columns }: { columns: string[] }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: radius.sm }}>
      {columns.map((column) => (
        <Text key={column} style={tableHeaderCellStyle}>
          {column}
        </Text>
      ))}
    </View>
  );
}

function TableRow({ columns }: { columns: string[] }) {
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}>
      {columns.map((column, index) => (
        <Text key={`${column}-${index}`} numberOfLines={1} style={tableCellStyle}>
          {column || '-'}
        </Text>
      ))}
    </View>
  );
}

function formatDate(value?: string | null) {
  if (!value) {
    return '-';
  }
  return new Date(value).toLocaleString();
}

const panelStyle = {
  marginTop: spacing.xl,
  backgroundColor: colors.card,
  borderRadius: radius.md,
  padding: spacing.lg,
  borderWidth: 1,
  borderColor: '#E2E8F0',
} as const;

const sectionTitleStyle = {
  fontFamily: typography.headingSemiBold,
  color: colors.textPrimary,
  fontSize: 20,
  marginBottom: spacing.md,
} as const;

const mutedStyle = {
  color: colors.textSecondary,
  fontFamily: typography.bodyRegular,
} as const;

const tableHeaderCellStyle = {
  width: 144,
  padding: spacing.md,
  color: colors.textSecondary,
  fontFamily: typography.bodyMedium,
} as const;

const tableCellStyle = {
  width: 144,
  padding: spacing.md,
  color: colors.textPrimary,
  fontFamily: typography.bodyRegular,
} as const;

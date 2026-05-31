import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollView, Text, View } from 'react-native';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { DashboardLayout } from '@components/layout/DashboardLayout';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { EmptyState } from '@components/ui/EmptyState';
import { useToast } from '@components/ui/Toast';
import { createAdmin, createDoctor, createUser, getAdminDashboard } from '@services/supabaseAdminService';
import { useSessionStore } from '@store/useSessionStore';
import { colors, radius, spacing, typography } from '@constants/theme';

const adminSchema = z.object({
  fullName: z.string().min(2, 'Enter the admin name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters').regex(/[A-Z]/, 'Use at least one uppercase letter'),
});

const userSchema = z.object({
  fullName: z.string().min(2, 'Enter the user name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters').regex(/[A-Z]/, 'Use at least one uppercase letter'),
});

const doctorSchema = z.object({
  fullName: z.string().min(2, 'Enter the doctor name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters').regex(/[A-Z]/, 'Use at least one uppercase letter'),
  specialization: z.string().min(2, 'Enter a specialization'),
  experienceYears: z.coerce.number().min(0, 'Enter a valid experience'),
  hospitalName: z.string().min(2, 'Enter a hospital name'),
  qualifications: z.string().min(2, 'Enter qualifications'),
  consultationFee: z.coerce.number().min(0, 'Enter a valid fee'),
  consultationDays: z.string().min(2, 'Enter consultation days'),
  consultationTime: z.string().min(2, 'Enter consultation time'),
  rating: z.coerce.number().min(0).max(5),
  reviewCount: z.coerce.number().min(0),
});

type AdminForm = z.infer<typeof adminSchema>;
type UserForm = z.infer<typeof userSchema>;
type DoctorForm = z.infer<typeof doctorSchema>;

export default function AdminTab() {
  const user = useSessionStore((s) => s.user);
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const isSuperadmin = user?.role === 'superadmin';
  const isAdmin = user?.role === 'admin' || isSuperadmin;
  const [activeModal, setActiveModal] = React.useState<'user' | 'doctor' | 'admin' | null>(null);

  const adminForm = useForm<AdminForm>({
    resolver: zodResolver(adminSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const userForm = useForm<UserForm>({
    resolver: zodResolver(userSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const doctorForm = useForm<DoctorForm>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      specialization: '',
      experienceYears: 0,
      hospitalName: '',
      qualifications: '',
      consultationFee: 0,
      consultationDays: '',
      consultationTime: '',
      rating: 0,
      reviewCount: 0,
    },
  });

  const dashboard = useQuery({
    queryKey: ['admin-dashboard', user?.role],
    enabled: isAdmin,
    queryFn: () => getAdminDashboard(user!.role),
  });

  const createAdminMutation = useMutation({
    mutationFn: createAdmin,
    onSuccess: async () => {
      adminForm.reset();
      setActiveModal(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      showToast({ type: 'success', title: 'Admin created', message: 'The new admin can now sign in.' });
    },
    onError: (error: Error) => {
      showToast({ type: 'error', title: 'Create admin failed', message: error.message });
    },
  });

  const createUserMutation = useMutation({
    mutationFn: createUser,
    onSuccess: async () => {
      userForm.reset();
      setActiveModal(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      showToast({ type: 'success', title: 'User created', message: 'The new user can now sign in.' });
    },
    onError: (error: Error) => {
      showToast({ type: 'error', title: 'Create user failed', message: error.message });
    },
  });

  const createDoctorMutation = useMutation({
    mutationFn: createDoctor,
    onSuccess: async () => {
      doctorForm.reset();
      setActiveModal(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      showToast({ type: 'success', title: 'Doctor created', message: 'The new doctor can now sign in.' });
    },
    onError: (error: Error) => {
      showToast({ type: 'error', title: 'Create doctor failed', message: error.message });
    },
  });

  const onCreateAdmin = adminForm.handleSubmit((values) => createAdminMutation.mutate(values));
  const onCreateUser = userForm.handleSubmit((values) => createUserMutation.mutate(values));
  const onCreateDoctor = doctorForm.handleSubmit((values) =>
    createDoctorMutation.mutate({
      ...values,
      qualifications: values.qualifications.split(',').map((item) => item.trim()).filter(Boolean),
      consultationDays: values.consultationDays.split(',').map((item) => item.trim()).filter(Boolean),
    })
  );

  if (!isAdmin) {
    return (
      <DashboardLayout title="Users">
        <EmptyState title="Admin access only" subtitle="Sign in as an admin or superadmin to view this dashboard." />
      </DashboardLayout>
    );
  }

  const users = dashboard.data?.users ?? [];
  const activities = dashboard.data?.activities ?? [];
  const patientUsers = users.filter((item) => item.role === 'patient');
  const doctorUsers = users.filter((item) => item.role === 'doctor');
  const adminUsers = users.filter((item) => item.role === 'admin');
  const superadminUsers = users.filter((item) => item.role === 'superadmin');
  const roleSections = isSuperadmin
    ? [
        { title: 'Users', items: patientUsers, action: { label: 'Add User', modal: 'user' as const } },
        { title: 'Doctors', items: doctorUsers, action: { label: 'Add Doctor', modal: 'doctor' as const } },
        { title: 'Admins', items: adminUsers, action: { label: 'Add Admin', modal: 'admin' as const } },
        { title: 'Superadmins', items: superadminUsers },
      ]
    : [
        { title: 'Users', items: patientUsers, action: { label: 'Add User', modal: 'user' as const } },
        { title: 'Doctors', items: doctorUsers, action: { label: 'Add Doctor', modal: 'doctor' as const } },
      ];

  return (
    <DashboardLayout>
      <View style={{ gap: spacing.md }}>
        <Metric label="Users" value={users.length} />
        <Metric label="Recent activity" value={activities.length} />
      </View>

      {roleSections.map((section) => (
        <UserTableSection
          key={section.title}
          title={section.title}
          users={section.items}
          loading={dashboard.isLoading}
          action={section.action}
          onActionPress={(modal) => setActiveModal(modal)}
        />
      ))}

      <View style={panelStyle}>
        <Text style={sectionTitleStyle}>Recent activity</Text>
        {activities.length === 0 ? (
          <Text style={mutedStyle}>No recent activity yet.</Text>
        ) : (
          <View style={{ maxWidth: '100%', overflow: 'hidden' }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxWidth: '100%' }}>
              <View style={{ minWidth: 860 }}>
                <TableHeader columns={['User', 'Email', 'Action', 'Metadata', 'Time']} />
                {activities.map((activity) => {
                  const actor = Array.isArray(activity.users) ? activity.users[0] : activity.users;
                  const metadataEmail = getMetadataText(activity.metadata, 'email');
                  const actorName = actor?.full_name ?? metadataEmail ?? 'System';
                  const actorEmail = actor?.email ?? metadataEmail ?? '-';
                  return (
                    <TableRow
                      key={activity.id}
                      columns={[
                        actorName,
                        actorEmail,
                        activity.action.replace(/_/g, ' '),
                        formatMetadata(activity.metadata),
                        formatDate(activity.created_at),
                      ]}
                    />
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}
      </View>

      <AppModal visible={activeModal === 'user'} title="Add User" onClose={() => setActiveModal(null)}>
        <Controller
          control={userForm.control}
          name="fullName"
          render={({ field }) => <AppInput label="Full Name" value={field.value} onChangeText={field.onChange} error={userForm.formState.errors.fullName?.message} />}
        />
        <Controller
          control={userForm.control}
          name="email"
          render={({ field }) => (
            <AppInput label="Email" value={field.value} onChangeText={field.onChange} keyboardType="email-address" error={userForm.formState.errors.email?.message} />
          )}
        />
        <Controller
          control={userForm.control}
          name="password"
          render={({ field }) => <AppInput label="Password" value={field.value} onChangeText={field.onChange} secureTextEntry error={userForm.formState.errors.password?.message} />}
        />
        <AppButton title="Create User" onPress={onCreateUser} loading={createUserMutation.isPending} />
      </AppModal>

      <AppModal visible={activeModal === 'doctor'} title="Add Doctor" onClose={() => setActiveModal(null)}>
        <Controller control={doctorForm.control} name="fullName" render={({ field }) => <AppInput label="Full Name" value={field.value} onChangeText={field.onChange} error={doctorForm.formState.errors.fullName?.message} />} />
        <Controller control={doctorForm.control} name="email" render={({ field }) => <AppInput label="Email" value={field.value} onChangeText={field.onChange} keyboardType="email-address" error={doctorForm.formState.errors.email?.message} />} />
        <Controller control={doctorForm.control} name="password" render={({ field }) => <AppInput label="Password" value={field.value} onChangeText={field.onChange} secureTextEntry error={doctorForm.formState.errors.password?.message} />} />
        <Controller control={doctorForm.control} name="specialization" render={({ field }) => <AppInput label="Specialization" value={field.value} onChangeText={field.onChange} error={doctorForm.formState.errors.specialization?.message} />} />
        <Controller control={doctorForm.control} name="experienceYears" render={({ field }) => <AppInput label="Experience Years" value={String(field.value)} onChangeText={field.onChange} keyboardType="numeric" error={doctorForm.formState.errors.experienceYears?.message} />} />
        <Controller control={doctorForm.control} name="hospitalName" render={({ field }) => <AppInput label="Hospital Name" value={field.value} onChangeText={field.onChange} error={doctorForm.formState.errors.hospitalName?.message} />} />
        <Controller control={doctorForm.control} name="qualifications" render={({ field }) => <AppInput label="Qualifications (comma separated)" value={field.value} onChangeText={field.onChange} error={doctorForm.formState.errors.qualifications?.message} />} />
        <Controller control={doctorForm.control} name="consultationFee" render={({ field }) => <AppInput label="Consultation Fee" value={String(field.value)} onChangeText={field.onChange} keyboardType="numeric" error={doctorForm.formState.errors.consultationFee?.message} />} />
        <Controller control={doctorForm.control} name="consultationDays" render={({ field }) => <AppInput label="Consultation Days (comma separated)" value={field.value} onChangeText={field.onChange} error={doctorForm.formState.errors.consultationDays?.message} />} />
        <Controller control={doctorForm.control} name="consultationTime" render={({ field }) => <AppInput label="Consultation Time" value={field.value} onChangeText={field.onChange} error={doctorForm.formState.errors.consultationTime?.message} />} />
        <Controller control={doctorForm.control} name="rating" render={({ field }) => <AppInput label="Rating" value={String(field.value)} onChangeText={field.onChange} keyboardType="numeric" error={doctorForm.formState.errors.rating?.message} />} />
        <Controller control={doctorForm.control} name="reviewCount" render={({ field }) => <AppInput label="Review Count" value={String(field.value)} onChangeText={field.onChange} keyboardType="numeric" error={doctorForm.formState.errors.reviewCount?.message} />} />
        <AppButton title="Create Doctor" onPress={onCreateDoctor} loading={createDoctorMutation.isPending} />
      </AppModal>

      <AppModal visible={activeModal === 'admin'} title="Add Admin" onClose={() => setActiveModal(null)}>
        <Controller
          control={adminForm.control}
          name="fullName"
          render={({ field }) => <AppInput label="Full Name" value={field.value} onChangeText={field.onChange} error={adminForm.formState.errors.fullName?.message} />}
        />
        <Controller
          control={adminForm.control}
          name="email"
          render={({ field }) => <AppInput label="Email" value={field.value} onChangeText={field.onChange} keyboardType="email-address" error={adminForm.formState.errors.email?.message} />}
        />
        <Controller
          control={adminForm.control}
          name="password"
          render={({ field }) => <AppInput label="Password" value={field.value} onChangeText={field.onChange} secureTextEntry error={adminForm.formState.errors.password?.message} />}
        />
        <AppButton title="Create Admin" onPress={onCreateAdmin} loading={createAdminMutation.isPending} />
      </AppModal>
    </DashboardLayout>
  );
}

function UserTableSection({
  title,
  users,
  loading,
  action,
  onActionPress,
}: {
  title: string;
  users: Array<{ id: string; full_name: string; email: string; role: string; created_at?: string; last_sign_in_at?: string | null }>;
  loading: boolean;
  action?: { label: string; modal: 'user' | 'doctor' | 'admin' };
  onActionPress: (modal: 'user' | 'doctor' | 'admin') => void;
}) {
  return (
    <View style={panelStyle}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginBottom: spacing.md }}>
        <Text style={sectionTitleStyle}>{title}</Text>
        {action ? (
          <AppButton title={action.label} onPress={() => onActionPress(action.modal)} style={actionButtonStyle} />
        ) : null}
      </View>
      {loading ? (
        <Text style={mutedStyle}>Loading {title.toLowerCase()}...</Text>
      ) : users.length === 0 ? (
        <Text style={mutedStyle}>No {title.toLowerCase()} found.</Text>
      ) : (
        <View style={{ maxWidth: '100%', overflow: 'hidden' }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxWidth: '100%' }}>
            <View style={{ minWidth: 720 }}>
              <TableHeader columns={['Name', 'Email', 'Role', 'Signed up', 'Last sign in']} />
              {users.map((item) => (
                <TableRow
                  key={item.id}
                  columns={[item.full_name, item.email, item.role, formatDate(item.created_at), formatDate(item.last_sign_in_at)]}
                />
              ))}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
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

function formatMetadata(metadata: Record<string, unknown> | null | undefined) {
  if (!metadata || Object.keys(metadata).length === 0) {
    return '-';
  }

  return Object.entries(metadata)
    .slice(0, 2)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(' | ');
}

function getMetadataText(metadata: Record<string, unknown> | null | undefined, key: string) {
  const value = metadata?.[key];
  return typeof value === 'string' && value.trim() ? value : null;
}

const panelStyle = {
  marginTop: spacing.xl,
  backgroundColor: colors.card,
  borderRadius: radius.md,
  padding: spacing.lg,
  borderWidth: 1,
  borderColor: '#E2E8F0',
} as const;

const actionButtonStyle = {
  borderRadius: 18,
  paddingHorizontal: spacing.lg,
  paddingVertical: spacing.sm,
  shadowColor: '#1D4ED8',
  shadowOpacity: 0.12,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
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

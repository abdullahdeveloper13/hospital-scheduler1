import React from 'react';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pressable, Text, View } from 'react-native';
import { AuthShell } from '@components/layout/AuthShell';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { Chip } from '@components/ui/Chip';
import { useToast } from '@components/ui/Toast';
import { useDoctorSignUp, useSignIn } from '@hooks/useAuthSession';
import { colors, radius, spacing, typography } from '@constants/theme';
import { SPECIALIZATIONS } from '@constants/index';
import { homeForRole } from '@utils/navigation';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  specialization: z.string().min(2, 'Choose a specialization'),
  experienceYears: z.coerce.number().min(0, 'Enter a valid number').max(70),
  department: z.string().optional(),
  hospitalName: z.string().min(2, 'Enter your hospital or clinic'),
  hospitalCity: z.string().min(2, 'Enter the city'),
  consultationFee: z.coerce.number().min(0, 'Enter a valid fee'),
  qualifications: z.string().min(2, 'List at least one qualification'),
  languages: z.string().optional(),
  consultationDays: z.array(z.string()).min(1, 'Select at least one day'),
  consultationTime: z.string().min(3, 'Use a format like 09:00-13:00'),
  slotMinutes: z.coerce.number().min(15).max(120),
  bio: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function DoctorSignupScreen() {
  const mutation = useDoctorSignUp();
  const signInMutation = useSignIn();
  const { showToast } = useToast();
  const { control, handleSubmit, formState, setValue, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      specialization: '',
      experienceYears: 0,
      department: '',
      hospitalName: '',
      hospitalCity: '',
      consultationFee: 0,
      qualifications: '',
      languages: '',
      consultationDays: [],
      consultationTime: '09:00-13:00',
      slotMinutes: 30,
      bio: '',
    },
  });

  const selectedDays = watch('consultationDays');
  const specialization = watch('specialization');

  const toggleDay = (day: string) => {
    const next = selectedDays.includes(day)
      ? selectedDays.filter((item) => item !== day)
      : [...selectedDays, day];
    setValue('consultationDays', next, { shouldValidate: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        specialization: values.specialization,
        experienceYears: values.experienceYears,
        hospitalName: values.hospitalName,
        hospitalCity: values.hospitalCity,
        qualifications: values.qualifications.split(',').map((item) => item.trim()).filter(Boolean),
        consultationFee: values.consultationFee,
        consultationDays: values.consultationDays,
        consultationTime: values.consultationTime,
        bio: values.bio?.trim() || undefined,
        languages: values.languages?.split(',').map((item) => item.trim()).filter(Boolean),
        department: values.department?.trim() || undefined,
        slotMinutes: values.slotMinutes,
      });

      try {
        const user = await signInMutation.mutateAsync({ email: values.email, password: values.password });
        showToast({ type: 'success', title: 'Welcome to CareSlot', message: 'Your practice profile is ready.' });
        router.replace(homeForRole(user.role) as never);
      } catch {
        showToast({
          type: 'success',
          title: 'Application submitted',
          message: 'Sign in with your email and password to continue.',
        });
        router.replace('/login' as never);
      }
    } catch (error: any) {
      showToast({ type: 'error', title: 'Could not create doctor account', message: error?.message ?? 'Please try again.' });
    }
  });

  return (
    <AuthShell
      title="Join as a doctor"
      subtitle="Create a verified practice profile and let patients book the times that work for you."
      footer={
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
          <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13 }}>
            Looking for patient care?
          </Text>
          <Link href={'/signup' as never} asChild>
            <Pressable>
              <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium, fontSize: 13 }}>Patient signup</Text>
            </Pressable>
          </Link>
        </View>
      }
    >
      <Text style={sectionTitle}>Account</Text>
      <Controller
        control={control}
        name="fullName"
        render={({ field }) => (
          <AppInput
            label="Full name"
            value={field.value}
            onChangeText={field.onChange}
            autoCapitalize="words"
            leftIcon="person-outline"
            error={formState.errors.fullName?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <AppInput
            label="Email address"
            value={field.value}
            onChangeText={field.onChange}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon="mail-outline"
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
            autoCapitalize="none"
            leftIcon="lock-closed-outline"
            hint="8+ characters, one uppercase letter and one number."
            error={formState.errors.password?.message}
          />
        )}
      />

      <Text style={sectionTitle}>Practice details</Text>
      <Text style={fieldLabel}>Specialization</Text>
      <View style={chipWrap}>
        {SPECIALIZATIONS.map((item) => (
          <Chip
            key={item}
            label={item}
            selected={specialization === item}
            onPress={() => setValue('specialization', item, { shouldValidate: true })}
          />
        ))}
      </View>
      {formState.errors.specialization ? <Text style={errorText}>{formState.errors.specialization.message}</Text> : null}

      <View style={{ marginTop: spacing.md }}>
        <Controller
          control={control}
          name="experienceYears"
          render={({ field }) => (
            <AppInput
              label="Years of experience"
              value={String(field.value)}
              onChangeText={field.onChange}
              keyboardType="number-pad"
              leftIcon="time-outline"
              error={formState.errors.experienceYears?.message}
            />
          )}
        />
      </View>
      <Controller
        control={control}
        name="department"
        render={({ field }) => (
          <AppInput
            label="Department (optional)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            leftIcon="business-outline"
            placeholder="e.g. Cardiology"
          />
        )}
      />
      <Controller
        control={control}
        name="hospitalName"
        render={({ field }) => (
          <AppInput
            label="Hospital or clinic"
            value={field.value}
            onChangeText={field.onChange}
            leftIcon="medkit-outline"
            error={formState.errors.hospitalName?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="hospitalCity"
        render={({ field }) => (
          <AppInput
            label="City"
            value={field.value}
            onChangeText={field.onChange}
            leftIcon="location-outline"
            error={formState.errors.hospitalCity?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="consultationFee"
        render={({ field }) => (
          <AppInput
            label="Consultation fee"
            value={String(field.value)}
            onChangeText={field.onChange}
            keyboardType="decimal-pad"
            leftIcon="cash-outline"
            error={formState.errors.consultationFee?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="qualifications"
        render={({ field }) => (
          <AppInput
            label="Qualifications"
            value={field.value}
            onChangeText={field.onChange}
            leftIcon="ribbon-outline"
            placeholder="MBBS, FCPS — comma separated"
            error={formState.errors.qualifications?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="languages"
        render={({ field }) => (
          <AppInput
            label="Languages (optional)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            leftIcon="language-outline"
            placeholder="English, Urdu"
          />
        )}
      />

      <Text style={sectionTitle}>Consultation schedule</Text>
      <Text style={fieldLabel}>Available days</Text>
      <View style={chipWrap}>
        {DAYS.map((day) => (
          <Chip key={day} label={day.slice(0, 3)} selected={selectedDays.includes(day)} onPress={() => toggleDay(day)} />
        ))}
      </View>
      {formState.errors.consultationDays ? <Text style={errorText}>{formState.errors.consultationDays.message}</Text> : null}

      <View style={{ marginTop: spacing.md }}>
        <Controller
          control={control}
          name="consultationTime"
          render={({ field }) => (
            <AppInput
              label="Consultation hours"
              value={field.value}
              onChangeText={field.onChange}
              leftIcon="alarm-outline"
              placeholder="09:00-13:00"
              hint="Use 24-hour or AM/PM ranges, e.g. 9:00 AM - 1:00 PM."
              error={formState.errors.consultationTime?.message}
            />
          )}
        />
      </View>
      <Controller
        control={control}
        name="slotMinutes"
        render={({ field }) => (
          <AppInput
            label="Slot length (minutes)"
            value={String(field.value)}
            onChangeText={field.onChange}
            keyboardType="number-pad"
            leftIcon="hourglass-outline"
            error={formState.errors.slotMinutes?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="bio"
        render={({ field }) => (
          <AppInput
            label="Professional bio (optional)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            multiline
            numberOfLines={4}
            placeholder="Share your approach to care and areas of focus."
          />
        )}
      />

      <View style={{ marginTop: spacing.sm }}>
        <AppButton
          title="Create doctor account"
          onPress={onSubmit}
          loading={mutation.isPending || signInMutation.isPending}
          fullWidth
          size="lg"
          icon="checkmark-circle-outline"
        />
      </View>
      <Text style={disclaimer}>
        Doctor accounts are reviewed before public listing. You can update your schedule and profile after signing in.
      </Text>
    </AuthShell>
  );
}

const sectionTitle = {
  color: colors.textPrimary,
  fontFamily: typography.headingSemiBold,
  fontSize: 15,
  marginTop: spacing.md,
  marginBottom: spacing.md,
} as const;

const fieldLabel = {
  color: colors.textPrimary,
  fontFamily: typography.bodyMedium,
  fontSize: 14,
  marginBottom: spacing.sm,
} as const;

const chipWrap = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: spacing.sm,
} as const;

const errorText = {
  color: colors.danger,
  fontFamily: typography.bodyRegular,
  fontSize: 12,
  marginTop: spacing.xs,
} as const;

const disclaimer = {
  color: colors.textSecondary,
  fontFamily: typography.bodyRegular,
  fontSize: 11,
  lineHeight: 16,
  marginTop: spacing.md,
  textAlign: 'center',
} as const;

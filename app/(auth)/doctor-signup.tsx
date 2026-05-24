import React from 'react';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { BrandLogo } from '@components/ui/BrandLogo';
import { useToast } from '@components/ui/Toast';
import { useDoctorSignUp } from '@hooks/useAuthSession';
import { colors, radius, spacing, typography } from '@constants/theme';

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8).regex(/[A-Z]/, 'Use at least one uppercase letter').regex(/[0-9]/, 'Use at least one number'),
  specialization: z.string().min(2),
  experienceYears: z.coerce.number().min(0),
  hospitalName: z.string().min(2),
  qualifications: z.string().min(2),
  consultationFee: z.coerce.number().min(0),
  consultationDays: z.string().min(2),
  consultationTime: z.string().min(2),
  rating: z.coerce.number().min(0).max(5),
  reviewCount: z.coerce.number().min(0),
});

type FormData = z.infer<typeof schema>;

export default function DoctorSignupScreen() {
  const mutation = useDoctorSignUp();
  const { showToast } = useToast();
  const { control, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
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

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        email: values.email,
        password: values.password,
        fullName: values.fullName,
        role: 'doctor',
        specialization: values.specialization,
        experienceYears: values.experienceYears,
        hospitalName: values.hospitalName,
        qualifications: values.qualifications.split(',').map((item) => item.trim()).filter(Boolean),
        consultationFee: values.consultationFee,
        consultationDays: values.consultationDays.split(',').map((item) => item.trim()).filter(Boolean),
        consultationTime: values.consultationTime,
        rating: values.rating,
        reviewCount: values.reviewCount,
      });
      showToast({ type: 'success', title: 'Doctor account created', message: 'Check your email to confirm your account.' });
      router.replace('/(auth)/login');
    } catch (error: any) {
      showToast({ type: 'error', title: 'Doctor signup failed', message: error.message ?? 'Please try again.' });
    }
  });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xxl + spacing.lg }}>
        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl, borderWidth: 1, borderColor: '#E2E8F0' }}>
          <BrandLogo />
          <Text style={{ marginTop: spacing.xl, color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 28 }}>
            Doctor signup
          </Text>
          <Text style={{ color: colors.textSecondary, marginBottom: spacing.xl }}>Create a doctor profile and consultation schedule.</Text>
          {fields.map((field) => (
            <Controller
              key={field.name}
              control={control}
              name={field.name as keyof FormData}
              render={({ field: controllerField }) => (
                <AppInput
                  label={field.label}
                  value={String(controllerField.value ?? '')}
                  onChangeText={controllerField.onChange}
                  secureTextEntry={field.name === 'password'}
                  keyboardType={field.numeric ? 'decimal-pad' : field.name === 'email' ? 'email-address' : 'default'}
                  error={formState.errors[field.name as keyof FormData]?.message as string | undefined}
                />
              )}
            />
          ))}
          <AppButton title="Create Doctor Account" onPress={onSubmit} loading={mutation.isPending} />
          <Link href="/(auth)/signup" asChild>
            <Pressable style={{ alignItems: 'center', marginTop: spacing.lg }}>
              <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium }}>Back to normal signup</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const fields = [
  { name: 'fullName', label: 'Name' },
  { name: 'email', label: 'Email' },
  { name: 'password', label: 'Password' },
  { name: 'specialization', label: 'Specialization' },
  { name: 'experienceYears', label: 'Experience Years', numeric: true },
  { name: 'hospitalName', label: 'Current Hospital Name' },
  { name: 'qualifications', label: 'Qualifications (comma separated)' },
  { name: 'consultationFee', label: 'Consultation Fees', numeric: true },
  { name: 'consultationDays', label: 'Consultation Days (comma separated)' },
  { name: 'consultationTime', label: 'Consultation Time' },
  { name: 'rating', label: 'Rating', numeric: true },
  { name: 'reviewCount', label: 'Review Count', numeric: true },
];

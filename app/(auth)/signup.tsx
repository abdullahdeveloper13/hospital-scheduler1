import React from 'react';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Text, View } from 'react-native';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { useSignUp } from '@hooks/useAuthSession';
import { spacing, typography } from '@constants/theme';

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email('Enter a valid email'),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Use at least one uppercase letter')
    .regex(/[0-9]/, 'Use at least one number'),
});

type FormData = z.infer<typeof schema>;

export default function SignupScreen() {
  const mutation = useSignUp();

  const { control, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        email: values.email,
        password: values.password,
        fullName: values.fullName,
        role: 'patient',
      });
      Alert.alert('Verification required', 'Check your email to verify your account.');
      router.replace('/(auth)/login');
    } catch (error: any) {
      Alert.alert('Signup failed', error.message ?? 'Please try again.');
    }
  });

  return (
    <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: '#F8FAFC' }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, marginBottom: spacing.xl }}>
        Create Account
      </Text>
      <Controller
        control={control}
        name="fullName"
        render={({ field }) => (
          <AppInput
            label="Full Name"
            value={field.value}
            onChangeText={field.onChange}
            error={formState.errors.fullName?.message}
          />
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

      <View style={{ marginTop: spacing.md }}>
        <AppButton title="Sign Up" onPress={onSubmit} loading={mutation.isPending} />
      </View>

      <View style={{ marginTop: spacing.xl }}>
        <Link href="/(auth)/login">Already have an account? Login</Link>
      </View>
    </View>
  );
}

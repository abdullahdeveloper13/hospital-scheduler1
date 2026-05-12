import React from 'react';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Text, View } from 'react-native';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { useSignIn } from '@hooks/useAuthSession';
import { spacing, typography } from '@constants/theme';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters'),
});

type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const signInMutation = useSignIn();
  const { control, handleSubmit, formState } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await signInMutation.mutateAsync(values);
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Login failed', error.message ?? 'Please try again.');
    }
  });

  return (
    <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: '#F8FAFC' }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, marginBottom: spacing.xl }}>
        Welcome Back
      </Text>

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
        <AppButton title="Login" onPress={onSubmit} loading={signInMutation.isPending} />
      </View>

      <View style={{ marginTop: spacing.xl, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Link href="/(auth)/signup">Create account</Link>
        <Link href="/(auth)/forgot-password">Forgot password</Link>
      </View>
    </View>
  );
}

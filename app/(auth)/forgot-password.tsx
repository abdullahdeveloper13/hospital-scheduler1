import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { sendPasswordReset } from '@services/supabaseAuthService';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { typography, spacing } from '@constants/theme';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const onReset = async () => {
    try {
      setLoading(true);
      await sendPasswordReset(email);
      Alert.alert('Check your inbox', 'Password reset email sent.');
    } catch (error: any) {
      Alert.alert('Reset failed', error.message ?? 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: '#F8FAFC' }}>
      <Text style={{ fontFamily: typography.headingSemiBold, fontSize: 28, marginBottom: spacing.xl }}>
        Reset Password
      </Text>
      <AppInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <AppButton title="Send Reset Link" onPress={onReset} loading={loading} />
    </View>
  );
}

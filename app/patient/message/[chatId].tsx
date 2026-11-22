import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '@components/screens/ChatScreen';

export default function PatientChatRoute() {
  const { chatId } = useLocalSearchParams<{ chatId: string }>();
  return <ChatScreen chatId={chatId} role="patient" backHref="/patient/messages" />;
}

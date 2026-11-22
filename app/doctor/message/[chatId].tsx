import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '@components/screens/ChatScreen';

export default function DoctorChatRoute() {
  const { chatId } = useLocalSearchParams<{ chatId: string }>();
  return <ChatScreen chatId={chatId} role="doctor" backHref="/doctor/messages" />;
}

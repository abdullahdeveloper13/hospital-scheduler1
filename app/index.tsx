import React from 'react';
import { Redirect } from 'expo-router';
import { LoadingScreen } from '@components/ui/LoadingScreen';
import { useSessionStore } from '@store/useSessionStore';
import { homeForRole } from '@utils/navigation';

export default function Index() {
  const user = useSessionStore((s) => s.user);
  const initialized = useSessionStore((s) => s.initialized);

  if (!initialized) {
    return <LoadingScreen label="Checking your session…" />;
  }

  return <Redirect href={homeForRole(user?.role) as never} />;
}

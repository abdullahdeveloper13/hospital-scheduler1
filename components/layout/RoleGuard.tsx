import React from 'react';
import { Redirect } from 'expo-router';
import type { UserRole } from '@app-types/domain';
import { useSessionStore } from '@store/useSessionStore';
import { homeForRole } from '@utils/navigation';
import { LoadingScreen } from '@components/ui/LoadingScreen';

export function RoleGuard({ allow, children }: { allow: UserRole[]; children: React.ReactNode }) {
  const user = useSessionStore((s) => s.user);
  const initialized = useSessionStore((s) => s.initialized);

  if (!initialized) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Redirect href={'/login' as never} />;
  }

  if (!allow.includes(user.role)) {
    return <Redirect href={homeForRole(user.role) as never} />;
  }

  return <>{children}</>;
}

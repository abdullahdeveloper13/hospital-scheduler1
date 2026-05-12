import { Redirect } from 'expo-router';
import { useSessionStore } from '@store/useSessionStore';

export default function Index() {
  const user = useSessionStore((s) => s.user);
  return <Redirect href={user ? '/(tabs)' : '/(auth)/login'} />;
}

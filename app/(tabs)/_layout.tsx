import { Tabs } from 'expo-router';
import { colors } from '@constants/theme';
import { useSessionStore } from '@store/useSessionStore';

export default function TabsLayout() {
  const user = useSessionStore((s) => s.user);
  const canUseAdmin = user?.role === 'admin' || user?.role === 'superadmin';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="doctors" options={{ title: 'Doctors' }} />
      <Tabs.Screen name="appointments" options={{ title: 'Appointments' }} />
      <Tabs.Screen name="payments" options={{ title: 'Payments' }} />
      <Tabs.Screen name="chat" options={{ title: 'Chat' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="admin" options={{ title: 'Admin', href: canUseAdmin ? '/(tabs)/admin' : null }} />
    </Tabs>
  );
}

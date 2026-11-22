import React from 'react';
import { Slot } from 'expo-router';
import { RoleGuard } from '@components/layout/RoleGuard';
import { RoleShell, type ShellNavItem } from '@components/layout/RoleShell';

const items: ShellNavItem[] = [
  { key: 'home', label: 'Home', href: '/doctor/home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'appointments', label: 'Visits', href: '/doctor/appointments', icon: 'calendar-outline', activeIcon: 'calendar' },
  { key: 'patients', label: 'Patients', href: '/doctor/patients', icon: 'people-outline', activeIcon: 'people' },
  { key: 'messages', label: 'Messages', href: '/doctor/messages', icon: 'chatbubbles-outline', activeIcon: 'chatbubbles', match: ['/doctor/messages', '/doctor/message'] },
  { key: 'profile', label: 'Profile', href: '/doctor/profile', icon: 'person-outline', activeIcon: 'person' },
];

export default function DoctorLayout() {
  return (
    <RoleGuard allow={['doctor']}>
      <RoleShell role="doctor" basePath="/doctor" items={items}>
        <Slot />
      </RoleShell>
    </RoleGuard>
  );
}

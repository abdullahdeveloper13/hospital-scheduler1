import React from 'react';
import { Slot } from 'expo-router';
import { RoleGuard } from '@components/layout/RoleGuard';
import { RoleShell, type ShellNavItem } from '@components/layout/RoleShell';

const items: ShellNavItem[] = [
  { key: 'home', label: 'Home', href: '/patient/home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'doctors', label: 'Doctors', href: '/patient/doctors', icon: 'medkit-outline', activeIcon: 'medkit', match: ['/patient/doctors', '/patient/doctor'] },
  { key: 'hospitals', label: 'Hospitals', href: '/patient/hospitals', icon: 'business-outline', activeIcon: 'business', match: ['/patient/hospitals', '/patient/hospital'] },
  { key: 'diseases', label: 'Diseases', href: '/patient/diseases', icon: 'pulse-outline', activeIcon: 'pulse', match: ['/patient/diseases', '/patient/disease'] },
  { key: 'appointments', label: 'Visits', href: '/patient/appointments', icon: 'calendar-outline', activeIcon: 'calendar' },
  { key: 'messages', label: 'Messages', href: '/patient/messages', icon: 'chatbubbles-outline', activeIcon: 'chatbubbles', match: ['/patient/messages', '/patient/message'] },
];

export default function PatientLayout() {
  return (
    <RoleGuard allow={['patient']}>
      <RoleShell role="patient" basePath="/patient" items={items}>
        <Slot />
      </RoleShell>
    </RoleGuard>
  );
}

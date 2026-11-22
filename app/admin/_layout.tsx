import React from 'react';
import { Slot } from 'expo-router';
import { RoleGuard } from '@components/layout/RoleGuard';
import { RoleShell, type ShellNavItem } from '@components/layout/RoleShell';

const items: ShellNavItem[] = [
  { key: 'home', label: 'Dashboard', href: '/admin/home', icon: 'grid-outline', activeIcon: 'grid' },
  { key: 'users', label: 'Users', href: '/admin/users', icon: 'people-outline', activeIcon: 'people' },
  { key: 'doctors', label: 'Doctors', href: '/admin/doctors', icon: 'medkit-outline', activeIcon: 'medkit' },
  { key: 'hospitals', label: 'Hospitals', href: '/admin/hospitals', icon: 'business-outline', activeIcon: 'business' },
  { key: 'diseases', label: 'Diseases', href: '/admin/diseases', icon: 'pulse-outline', activeIcon: 'pulse' },
  { key: 'more', label: 'More', href: '/admin/more', icon: 'ellipsis-horizontal-circle-outline', activeIcon: 'ellipsis-horizontal-circle' },
];

export default function AdminLayout() {
  return (
    <RoleGuard allow={['admin', 'superadmin']}>
      <RoleShell role="admin" basePath="/admin" items={items}>
        <Slot />
      </RoleShell>
    </RoleGuard>
  );
}

import type { UserRole } from '@app-types/domain';

export const roleHome: Record<UserRole, string> = {
  patient: '/patient/home',
  doctor: '/doctor/home',
  admin: '/admin/home',
  superadmin: '/admin/home',
};

export function homeForRole(role: UserRole | null | undefined): string {
  if (!role) return '/login';
  return roleHome[role] ?? '/patient/home';
}

export function isAdminRole(role: UserRole | null | undefined): boolean {
  return role === 'admin' || role === 'superadmin';
}

export function displayRole(role: UserRole | null | undefined): string {
  if (role === 'superadmin') return 'Super Admin';
  if (role === 'admin') return 'Administrator';
  if (role === 'doctor') return 'Doctor';
  return 'Patient';
}

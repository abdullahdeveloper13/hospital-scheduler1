import { homeForRole, displayRole, isAdminRole } from '../utils/navigation';
import { validateEmail, validatePassword, capitalize } from '../utils/helpers';

describe('Navigation utilities', () => {
  it('returns correct home routes for different roles', () => {
    expect(homeForRole('patient')).toBe('/patient/home');
    expect(homeForRole('doctor')).toBe('/doctor/home');
    expect(homeForRole('admin')).toBe('/admin/home');
    expect(homeForRole('superadmin')).toBe('/admin/home');
    expect(homeForRole(null)).toBe('/login');
    expect(homeForRole(undefined)).toBe('/login');
  });

  it('correctly identifies admin roles', () => {
    expect(isAdminRole('admin')).toBe(true);
    expect(isAdminRole('superadmin')).toBe(true);
    expect(isAdminRole('doctor')).toBe(false);
    expect(isAdminRole('patient')).toBe(false);
  });

  it('formats display roles nicely', () => {
    expect(displayRole('superadmin')).toBe('Super Admin');
    expect(displayRole('admin')).toBe('Administrator');
    expect(displayRole('doctor')).toBe('Doctor');
    expect(displayRole('patient')).toBe('Patient');
  });
});

describe('Helper utilities', () => {
  it('validates email correctly', () => {
    expect(validateEmail('test@example.com').valid).toBe(true);
    expect(validateEmail('not-an-email').valid).toBe(false);
    expect(validateEmail('').valid).toBe(false);
  });

  it('validates password requirements', () => {
    expect(validatePassword('Weak').valid).toBe(false);
    expect(validatePassword('StrongPass1').valid).toBe(true);
  });

  it('capitalizes strings', () => {
    expect(capitalize('hospital')).toBe('Hospital');
  });
});

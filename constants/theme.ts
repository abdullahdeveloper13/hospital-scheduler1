import { Platform } from 'react-native';

/**
 * CareSlot design tokens.
 *
 * Shadows are intentionally disabled across the entire application. Depth is
 * expressed with borders and background contrast instead, which keeps Android
 * and iOS rendering consistent.
 */
export const colors = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: '#EFF6FF',
  secondary: '#14B8A6',
  secondaryDark: '#0D9488',
  secondarySoft: '#F0FDFA',
  accent: '#F59E0B',
  accentSoft: '#FFFBEB',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  surfaceStrong: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  success: '#10B981',
  successSoft: '#ECFDF5',
  warning: '#F59E0B',
  warningSoft: '#FFFBEB',
  danger: '#EF4444',
  dangerSoft: '#FEF2F2',
  info: '#3B82F6',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(15, 23, 42, 0.45)',
  darkBackground: '#0F172A',
  darkSurface: '#1E293B',
  darkText: '#E2E8F0',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
} as const;

const fontFamily = {
  regular: Platform.select({ ios: 'System', android: 'sans-serif', default: 'Inter, system-ui, sans-serif' }),
  medium: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'Inter, system-ui, sans-serif' }),
  semibold: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'Inter, system-ui, sans-serif' }),
  bold: Platform.select({ ios: 'System', android: 'sans-serif', default: 'Inter, system-ui, sans-serif' }),
};

export const fonts = {
  regular: fontFamily.regular,
  medium: fontFamily.medium,
  semibold: fontFamily.semibold,
  bold: fontFamily.bold,
} as const;

export const fontSizes = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  display: 30,
} as const;

export const typography = {
  headingBold: fonts.bold,
  headingSemiBold: fonts.semibold,
  bodyRegular: fonts.regular,
  bodyMedium: fonts.medium,
  button: fonts.semibold,
} as const;

export const noShadow = {
  shadowColor: 'transparent',
  shadowOpacity: 0,
  shadowRadius: 0,
  shadowOffset: { width: 0, height: 0 },
  elevation: 0,
} as const;

export const shadows = {
  none: noShadow,
  sm: noShadow,
  md: noShadow,
  lg: noShadow,
  xl: noShadow,
} as const;

export const statusTone = {
  pending: { bg: colors.warningSoft, text: '#B45309' },
  confirmed: { bg: colors.successSoft, text: '#047857' },
  completed: { bg: colors.primarySoft, text: colors.primaryDark },
  rejected: { bg: colors.dangerSoft, text: '#B91C1C' },
  cancelled: { bg: colors.surfaceMuted, text: colors.textSecondary },
} as const;

export const layout = {
  maxContentWidth: 1180,
  headerHeight: 64,
} as const;

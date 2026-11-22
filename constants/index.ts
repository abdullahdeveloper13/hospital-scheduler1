import { colors, fontSizes, fonts, radius, spacing } from './theme';

export const COLORS = colors;
export const SPACING = spacing;
export const BORDER_RADIUS = radius;
export const TYPOGRAPHY = {
  heading: fonts.bold,
  headingSemibold: fonts.semibold,
  bodyFont: fonts.regular,
  button: fonts.semibold,
  body: fontSizes.md,
  bodySmall: fontSizes.sm,
  bodyXSmall: fontSizes.xs,
  caption: fontSizes.xs,
  h1: fontSizes.display,
  h2: fontSizes.xxl,
  h3: fontSizes.xl,
  h4: fontSizes.lg,
} as const;

export const SHADOWS = {
  none: { shadowColor: 'transparent', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  sm: { shadowColor: 'transparent', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  md: { shadowColor: 'transparent', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  lg: { shadowColor: 'transparent', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  xl: { shadowColor: 'transparent', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
} as const;

export const USER_ROLES = ['patient', 'doctor', 'admin', 'superadmin'] as const;

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'] as const;

export const APPOINTMENT_SETTINGS = {
  slotDurationMinutes: 30,
  minAdvanceBookingHours: 1,
  maxAdvanceBookingDays: 90,
} as const;

export const PAGINATION = {
  defaultPageSize: 20,
  doctorsPageSize: 12,
  diseasesPageSize: 25,
  messagesPageSize: 50,
  notificationsPageSize: 30,
} as const;

export const SPECIALIZATIONS = [
  'General Physician',
  'Cardiology',
  'Dermatology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Psychiatry',
  'Ophthalmology',
  'Dentistry',
  'ENT',
  'Gynecology',
  'Urology',
  'Gastroenterology',
  'Pulmonology',
  'Endocrinology',
  'Oncology',
  'Nephrology',
  'Rheumatology',
  'Hematology',
  'Infectious Disease',
] as const;

export const DISEASE_CATEGORIES = [
  'Cardiovascular Diseases',
  'Respiratory Diseases',
  'Neurological Disorders',
  'Digestive System Diseases',
  'Endocrine and Metabolic Disorders',
  'Skin Diseases',
  'Kidney and Urinary Diseases',
  'Bone and Joint Diseases',
  'Infectious Diseases',
  'Blood Disorders',
  'Mental Health Conditions',
  'Eye Diseases',
  'Ear, Nose and Throat Conditions',
  "Women's Health Conditions",
  "Children's Health Conditions",
  'Cancer and Related Conditions',
] as const;

export const VALIDATION = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{3,4}[-\s.]?[0-9]{0,4}$/,
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
} as const;

export const ERROR_MESSAGES = {
  networkError: 'Network connection failed. Please check your internet connection.',
  serverError: 'Something went wrong. Please try again.',
  unauthorizedError: 'You are not authorized to perform this action.',
  notFoundError: 'The requested item could not be found.',
  validationError: 'Please check your input and try again.',
  slotUnavailable: 'This time slot is no longer available.',
  doubleBooking: 'This time slot has already been booked.',
  appointmentPast: 'Past appointments cannot be modified.',
} as const;

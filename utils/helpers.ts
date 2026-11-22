/**
 * UTILITY FUNCTIONS - SHARED HELPERS
 * 
 * Reusable functions used throughout the app
 * Keep code DRY (Don't Repeat Yourself)
 */

import { formatDistanceToNow, format, formatISO } from 'date-fns';
import { COLORS, VALIDATION } from '@constants/index';

/**
 * DATE & TIME UTILITIES
 */

/**
 * Format date for display (e.g., "2 hours ago")
 * Used in appointment list, notifications, chats
 */
export const formatTimeAgo = (date: Date | null): string => {
  if (!date) return '';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

/**
 * Format date for appointment display
 * Input: 2024-01-15T14:30:00
 * Output: "Mon, Jan 15 • 2:30 PM"
 */
export const formatAppointmentDate = (date: Date): string => {
  return format(new Date(date), 'EEE, MMM d • h:mm a');
};

/**
 * Format date for display in calendar
 * Input: 2024-01-15
 * Output: "January 15, 2024"
 */
export const formatDisplayDate = (date: Date): string => {
  return format(new Date(date), 'MMMM d, yyyy');
};

/**
 * Get time range for appointment slot
 * Input: startTime: 14:30, endTime: 15:00
 * Output: "2:30 PM - 3:00 PM"
 */
export const getTimeSlotDisplay = (startTime: Date, endTime: Date): string => {
  const start = format(new Date(startTime), 'h:mm a');
  const end = format(new Date(endTime), 'h:mm a');
  return `${start} - ${end}`;
};

/**
 * Check if appointment is today
 * Used for "Today" labels in appointment list
 */
export const isToday = (date: Date): boolean => {
  const today = new Date();
  const appointmentDate = new Date(date);
  return (
    appointmentDate.getDate() === today.getDate() &&
    appointmentDate.getMonth() === today.getMonth() &&
    appointmentDate.getFullYear() === today.getFullYear()
  );
};

/**
 * Check if appointment is in upcoming 24 hours
 * Used for highlighting urgent appointments
 */
export const isWithin24Hours = (date: Date): boolean => {
  const now = new Date();
  const appointmentDate = new Date(date);
  const diffMs = appointmentDate.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  return diffHours > 0 && diffHours <= 24;
};

/**
 * VALIDATION UTILITIES
 */

/**
 * Validate email format
 * Returns: { valid: boolean, error?: string }
 */
export const validateEmail = (email: string): { valid: boolean; error?: string } => {
  if (!email) return { valid: false, error: 'Email is required' };
  if (!VALIDATION.email.test(email)) {
    return { valid: false, error: 'Invalid email format' };
  }
  return { valid: true };
};

/**
 * Validate phone number
 * Accepts formats: +1-234-567-8900, (234)567-8900, 234.567.8900, etc.
 */
export const validatePhone = (phone: string): { valid: boolean; error?: string } => {
  if (!phone) return { valid: false, error: 'Phone is required' };
  if (!VALIDATION.phone.test(phone)) {
    return { valid: false, error: 'Invalid phone format' };
  }
  return { valid: true };
};

/**
 * Validate password strength
 * Requirements:
 * - At least 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 */
export const validatePassword = (password: string): { valid: boolean; error?: string } => {
  if (!password) return { valid: false, error: 'Password is required' };
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must contain an uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: 'Password must contain a lowercase letter' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, error: 'Password must contain a number' };
  }
  return { valid: true };
};

/**
 * STRING & FORMAT UTILITIES
 */

/**
 * Capitalize first letter
 * Input: "hello" → Output: "Hello"
 */
export const capitalize = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Format phone number with country code
 * Input: "1234567890" → Output: "+1 (123) 456-7890"
 */
export const formatPhoneNumber = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `+1 (${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
};

/**
 * Format currency
 * Input: 150.5, "USD" → Output: "$150.50"
 */
export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
};

/**
 * Truncate text with ellipsis
 * Input: "Hello World", 8 → Output: "Hello..."
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
};

/**
 * Generate initials from name
 * Input: "John Doe" → Output: "JD"
 */
export const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

/**
 * COLOR & THEME UTILITIES
 */

/**
 * Get rating color based on rating value
 * 4.5-5.0: Green (excellent)
 * 3.5-4.4: Blue (good)
 * 2.5-3.4: Orange (fair)
 * Below 2.5: Red (poor)
 */
export const getRatingColor = (rating: number): string => {
  if (rating >= 4.5) return COLORS.success;
  if (rating >= 3.5) return COLORS.primary;
  if (rating >= 2.5) return COLORS.accent;
  return COLORS.danger;
};

/**
 * Get status color based on appointment status
 */
export const getStatusColor = (status: string): string => {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return COLORS.success;
    case 'scheduled':
      return COLORS.primary;
    case 'cancelled':
      return COLORS.danger;
    case 'in-progress':
      return COLORS.accent;
    default:
      return COLORS.textSecondary;
  }
};

/**
 * Get status badge background color
 */
export const getStatusBadgeColor = (status: string): { bg: string; text: string } => {
  const baseColor = getStatusColor(status);
  return {
    bg: baseColor + '20', // 20% opacity
    text: baseColor,
  };
};

/**
 * ARRAY & OBJECT UTILITIES
 */

/**
 * Group items by key
 * Input: items, (item) => item.category
 * Output: { category1: [item1, item2], category2: [item3] }
 */
export const groupBy = <T>(
  items: T[],
  keyGetter: (item: T) => string
): Record<string, T[]> => {
  return items.reduce((acc, item) => {
    const key = keyGetter(item);
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(item);
    return acc;
  }, {} as Record<string, T[]>);
};

/**
 * Remove duplicates from array
 */
export const removeDuplicates = <T>(
  items: T[],
  keyGetter?: (item: T) => string | number
): T[] => {
  if (!keyGetter) {
    return Array.from(new Set(items));
  }

  const seen = new Set();
  return items.filter((item) => {
    const key = keyGetter(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/**
 * Sort items by multiple properties
 * Usage: sortBy(items, ['name', 'age'])
 */
export const sortBy = <T extends Record<string, any>>(
  items: T[],
  keys: (keyof T)[]
): T[] => {
  return [...items].sort((a, b) => {
    for (const key of keys) {
      if (a[key] < b[key]) return -1;
      if (a[key] > b[key]) return 1;
    }
    return 0;
  });
};

/**
 * DISTANCE & LOCATION UTILITIES
 */

/**
 * Calculate distance between two coordinates (in km)
 * Uses Haversine formula
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Format distance in km or m
 * Input: 0.8 km → Output: "800 m"
 * Input: 2.5 km → Output: "2.5 km"
 */
export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
};

/**
 * RANDOM UTILITIES (for demo purposes)
 */

/**
 * Generate random ID
 */
export const generateRandomId = (length: number = 12): string => {
  return Math.random().toString(36).substring(2, 2 + length);
};

/**
 * Get random color
 */
export const getRandomColor = (): string => {
  const colors = [
    COLORS.primary,
    COLORS.secondary,
    COLORS.accent,
    COLORS.success,
    COLORS.warning,
    COLORS.danger,
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

/**
 * RETRY & ERROR UTILITIES
 */

/**
 * Retry async operation with exponential backoff
 * Usage: await retry(() => fetchData(), 3, 1000)
 */
export const retry = async <T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  delayMs: number = 1000
): Promise<T> => {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxAttempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs * Math.pow(2, attempt - 1)));
    }
  }
  throw new Error('Retry failed');
};

/**
 * DEBUGGING UTILITIES
 */

/**
 * Deep object diff (for debugging state changes)
 */
export const deepDiff = (obj1: any, obj2: any): any => {
  const result: any = {};
  for (const key in obj1) {
    if (JSON.stringify(obj1[key]) !== JSON.stringify(obj2[key])) {
      result[key] = {
        old: obj1[key],
        new: obj2[key],
      };
    }
  }
  return result;
};

/**
 * Debug log with timestamp
 */
export const debugLog = (label: string, data: any): void => {
  if (__DEV__) {
    console.log(`[${new Date().toISOString()}] ${label}:`, data);
  }
};

export default {
  formatTimeAgo,
  formatAppointmentDate,
  formatDisplayDate,
  getTimeSlotDisplay,
  isToday,
  isWithin24Hours,
  validateEmail,
  validatePhone,
  validatePassword,
  capitalize,
  formatPhoneNumber,
  formatCurrency,
  truncateText,
  getInitials,
  getRatingColor,
  getStatusColor,
  getStatusBadgeColor,
  groupBy,
  removeDuplicates,
  sortBy,
  calculateDistance,
  formatDistance,
  generateRandomId,
  getRandomColor,
  retry,
  deepDiff,
  debugLog,
};

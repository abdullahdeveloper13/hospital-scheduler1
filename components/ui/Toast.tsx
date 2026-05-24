import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@constants/theme';

type ToastType = 'success' | 'error' | 'info';

interface ToastState {
  message: string;
  title?: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (toast: ToastState) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const typeColor: Record<ToastType, string> = {
  success: colors.success,
  error: colors.danger,
  info: colors.primary,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const translateY = useRef(new Animated.Value(-120)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideToast = useCallback(() => {
    Animated.timing(translateY, {
      toValue: -120,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [translateY]);

  const showToast = useCallback(
    (nextToast: ToastState) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      setToast(nextToast);
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 220,
        useNativeDriver: true,
      }).start();

      timeoutRef.current = setTimeout(hideToast, 3200);
    },
    [hideToast, translateY]
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: spacing.lg,
            right: spacing.lg,
            top: spacing.xl,
            zIndex: 50,
            transform: [{ translateY }],
          }}
        >
          <View
            style={{
              borderLeftWidth: 5,
              borderLeftColor: typeColor[toast.type],
              backgroundColor: '#FFFFFF',
              borderRadius: radius.md,
              padding: spacing.md,
              shadowColor: '#0F172A',
              shadowOpacity: 0.12,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 8 },
              elevation: 6,
            }}
          >
            {!!toast.title && (
              <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>
                {toast.title}
              </Text>
            )}
            <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, marginTop: 2 }}>
              {toast.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return context;
}

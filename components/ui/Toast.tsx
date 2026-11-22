import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

const tone: Record<ToastType, { accent: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> = {
  success: { accent: colors.success, bg: colors.successSoft, icon: 'checkmark-circle' },
  error: { accent: colors.danger, bg: colors.dangerSoft, icon: 'alert-circle' },
  info: { accent: colors.primary, bg: colors.primarySoft, icon: 'information-circle' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const translateY = useRef(new Animated.Value(-140)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideToast = useCallback(() => {
    Animated.timing(translateY, {
      toValue: -140,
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

      timeoutRef.current = setTimeout(hideToast, 3400);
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
            top: insets.top + spacing.md,
            zIndex: 50,
            transform: [{ translateY }],
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: spacing.sm,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderLeftWidth: 4,
              borderLeftColor: tone[toast.type].accent,
              borderRadius: radius.md,
              padding: spacing.md,
              maxWidth: 560,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            <Ionicons name={tone[toast.type].icon} size={20} color={tone[toast.type].accent} />
            <View style={{ flex: 1 }}>
              {!!toast.title && (
                <Text style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 14 }}>
                  {toast.title}
                </Text>
              )}
              <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 13, marginTop: 1 }}>
                {toast.message}
              </Text>
            </View>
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

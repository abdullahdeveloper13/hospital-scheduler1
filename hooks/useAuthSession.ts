import { useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { getCurrentUserProfile, getSession, signIn, signOut, signUp, signUpDoctor } from '@services/supabaseAuthService';
import { useSessionStore } from '@store/useSessionStore';
import type { UserRole } from '@app-types/domain';

export function useSessionBootstrap() {
  const setUser = useSessionStore((s) => s.setUser);

  return useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const session = await getSession();
      if (session?.user) {
        const profile = await getCurrentUserProfile(session.user.id).catch(() => null);
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          full_name: profile?.full_name ?? (session.user.user_metadata?.full_name as string) ?? 'User',
          role: (profile?.role ?? session.user.user_metadata?.role ?? 'patient') as UserRole,
          avatar_url: profile?.avatar_url ?? (session.user.user_metadata?.avatar_url as string) ?? null,
          created_at: profile?.created_at,
          last_sign_in_at: session.user.last_sign_in_at,
        });
      }
      return session;
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useSignIn() {
  const setUser = useSessionStore((s) => s.setUser);

  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => signIn(input.email, input.password),
    onSuccess: async (data) => {
      if (!data.user) {
        return;
      }

      const profile = await getCurrentUserProfile(data.user.id).catch(() => null);
      setUser({
        id: data.user.id,
        email: data.user.email ?? '',
        full_name: profile?.full_name ?? (data.user.user_metadata?.full_name as string) ?? 'User',
        role: (profile?.role ?? data.user.user_metadata?.role ?? 'patient') as UserRole,
        avatar_url: profile?.avatar_url ?? null,
        created_at: profile?.created_at,
        last_sign_in_at: data.user.last_sign_in_at,
      });
    },
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: signUp,
  });
}

export function useDoctorSignUp() {
  return useMutation({
    mutationFn: signUpDoctor,
  });
}

export function useSignOut() {
  const setUser = useSessionStore((s) => s.setUser);

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      setUser(null);
      router.replace('/(auth)/login');
    },
  });
}

export function useAuthListener() {
  useEffect(() => {
    return () => {
      // Supabase listener can be added here if needed.
    };
  }, []);
}

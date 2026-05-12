import { useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getSession, signIn, signOut, signUp } from '@services/supabaseAuthService';
import { useSessionStore } from '@store/useSessionStore';

export function useSessionBootstrap() {
  const setUser = useSessionStore((s) => s.setUser);

  return useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const session = await getSession();
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          full_name: (session.user.user_metadata?.full_name as string) ?? 'User',
          role: (session.user.user_metadata?.role as 'patient' | 'doctor' | 'admin') ?? 'patient',
          avatar_url: (session.user.user_metadata?.avatar_url as string) ?? null,
        });
      }
      return session;
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useSignIn() {
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => signIn(input.email, input.password),
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: signUp,
  });
}

export function useSignOut() {
  const setUser = useSessionStore((s) => s.setUser);

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => setUser(null),
  });
}

export function useAuthListener() {
  useEffect(() => {
    return () => {
      // Supabase listener can be added here if needed.
    };
  }, []);
}

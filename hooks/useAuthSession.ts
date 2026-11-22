import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@supabase/client';
import {
  ensureDoctorProfile,
  getCurrentUserProfile,
  getSession,
  normalizeRole,
  signIn,
  signOut,
  signUpDoctor,
  signUpPatient,
  updateOwnProfile,
  type DoctorSignUpInput,
  type PatientSignUpInput,
} from '@services/supabaseAuthService';
import { useSessionStore } from '@store/useSessionStore';
import type { AppUser, UserRole } from '@app-types/domain';
import { homeForRole } from '@utils/navigation';

async function resolveUser(session: Session): Promise<AppUser | null> {
  const profile = await getCurrentUserProfile(session.user.id).catch(() => null);

  if (profile?.is_active === false) {
    await supabase.auth.signOut().catch(() => undefined);
    return null;
  }

  return {
    id: session.user.id,
    email: profile?.email ?? session.user.email ?? null,
    full_name: profile?.full_name ?? (session.user.user_metadata?.full_name as string) ?? 'User',
    role: normalizeRole(profile?.role ?? (session.user.user_metadata?.role as string | undefined)),
    phone: profile?.phone ?? null,
    avatar_url: profile?.avatar_url ?? (session.user.user_metadata?.avatar_url as string) ?? null,
    medical_history: profile?.medical_history ?? null,
    is_active: profile?.is_active ?? true,
    created_at: profile?.created_at ?? session.user.created_at,
    last_sign_in_at: session.user.last_sign_in_at,
  };
}

export function useSessionBootstrap() {
  const setUser = useSessionStore((s) => s.setUser);
  const setInitialized = useSessionStore((s) => s.setInitialized);

  useEffect(() => {
    let active = true;

    const applySession = async (session: Session | null) => {
      if (!active) return;

      if (!session?.user) {
        setUser(null);
        setInitialized(true);
        return;
      }

      try {
        const user = await resolveUser(session);
        if (!active) return;
        setUser(user);
        if (user?.role === 'doctor') {
          await ensureDoctorProfile({
            id: session.user.id,
            email: session.user.email,
            user_metadata: session.user.user_metadata,
          }).catch(() => undefined);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setInitialized(true);
      }
    };

    getSession()
      .then(applySession)
      .catch(() => {
        if (active) {
          setUser(null);
          setInitialized(true);
        }
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setInitialized(true);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setTimeout(() => {
          applySession(session);
        }, 0);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [setInitialized, setUser]);
}

export function useSignIn() {
  const setUser = useSessionStore((s) => s.setUser);

  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const data = await signIn(input.email, input.password);

      if (!data.session) {
        throw new Error('Sign in did not return a session.');
      }

      const user = await resolveUser(data.session);
      if (!user) {
        throw new Error('This account has been deactivated. Contact an administrator.');
      }

      setUser(user);

      if (user.role === 'doctor') {
        await ensureDoctorProfile({
          id: data.session.user.id,
          email: data.session.user.email,
          user_metadata: data.session.user.user_metadata,
        }).catch(() => undefined);
      }

      return user;
    },
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: (input: PatientSignUpInput) => signUpPatient(input),
  });
}

export function useDoctorSignUp() {
  return useMutation({
    mutationFn: (input: DoctorSignUpInput) => signUpDoctor(input),
  });
}

export function useSignOut() {
  const clearSession = useSessionStore((s) => s.clearSession);

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      clearSession();
      router.replace('/login');
    },
    onError: () => {
      clearSession();
      router.replace('/login');
    },
  });
}

export function useUpdateProfile() {
  const setUser = useSessionStore((s) => s.setUser);
  const user = useSessionStore((s) => s.user);

  return useMutation({
    mutationFn: async (input: { fullName: string; phone?: string | null; avatarUrl?: string | null }) => {
      if (!user) throw new Error('You must be signed in.');

      const phone = input.phone !== undefined ? input.phone : user.phone ?? null;
      const avatarUrl = input.avatarUrl !== undefined ? input.avatarUrl : user.avatar_url ?? null;

      await updateOwnProfile({ userId: user.id, fullName: input.fullName, phone, avatarUrl });

      const next: AppUser = {
        ...user,
        full_name: input.fullName.trim(),
        phone: phone?.trim() || null,
        avatar_url: avatarUrl?.trim() || null,
      };
      setUser(next);
      return next;
    },
  });
}

export function useRedirectToHome(role: UserRole | null | undefined) {
  useEffect(() => {
    if (role) {
      router.replace(homeForRole(role) as never);
    }
  }, [role]);
}

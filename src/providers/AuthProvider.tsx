import { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { useRouter, useSegments } from 'expo-router';
import { supabase } from '~/lib/supabase';
import { queryClient } from '~/lib/queryClient';
import { addBreadcrumb } from '~/lib/observability';
import { getHouseholdMemberships } from '~/services/households';
import type { Profile, Household, HouseholdMembership } from '~/types/models';

type MembershipWithHousehold = HouseholdMembership & { households: Household | null };

type AuthContextType = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  activeHousehold: Household | null;
  memberships: MembershipWithHousehold[] | null;
  isLoading: boolean;
  needsOnboarding: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeHousehold, setActiveHousehold] = useState<Household | null>(null);
  const [memberships, setMemberships] = useState<MembershipWithHousehold[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const router = useRouter();


  // Guard against race conditions: only apply results from the latest fetch.
  // Two layers of defence:
  //   1. AbortController — actually cancels the in-flight HTTP request when
  //      a new one starts. Cheaper, faster recovery, no wasted RTT on the
  //      stale request.
  //   2. fetchIdRef — synchronous local guard for any code path the abort
  //      signal can't reach (e.g. service helpers that don't yet thread the
  //      signal through). Belt and braces.
  const fetchIdRef = useRef(0);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchProfileAndHousehold = useCallback(async (userId: string): Promise<'ok' | 'onboarding' | 'error'> => {
    const fetchId = ++fetchIdRef.current;
    // Cancel the previous in-flight fetch — we no longer care about its result
    // and we don't want it racing against this one.
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .abortSignal(controller.signal)
        .maybeSingle();

      if (controller.signal.aborted) return 'ok';
      if (profileError) throw profileError;

      const membershipData = await getHouseholdMemberships(userId) as MembershipWithHousehold[];

      if (controller.signal.aborted) return 'ok';
      // Stale fetch — a newer one is in flight, discard results
      if (fetchId !== fetchIdRef.current) return 'ok';

      setProfile(profileData);
      setMemberships(membershipData);

      if (!profileData || !membershipData || membershipData.length === 0) {
        setNeedsOnboarding(true);
        setActiveHousehold(null);
        return 'onboarding';
      } else {
        setNeedsOnboarding(false);
        setActiveHousehold(membershipData[0]?.households ?? null);
        return 'ok';
      }
    } catch (error) {
      // Aborted by a newer fetch or by sign-out — silently swallow.
      if (controller.signal.aborted) return 'ok';
      if (error instanceof Error && error.name === 'AbortError') return 'ok';
      // Stale fetch guard
      if (fetchId !== fetchIdRef.current) return 'error';

      // Log to Sentry breadcrumb instead of console (avoid leaking auth errors to device logs)
      addBreadcrumb({ category: 'auth', message: 'Failed to fetch profile/household', level: 'warning' });

      // Distinguish network errors from "no profile" — don't redirect to
      // onboarding on transient failures, keep loading state so user sees
      // a spinner rather than being wrongly sent to create a new household.
      const isNetworkError =
        error instanceof TypeError ||
        (error instanceof Error &&
          /network|fetch|timeout|abort/i.test(error.message));

      if (isNetworkError) {
        // Don't set needsOnboarding — leave isLoading true so the
        // navigation guard shows spinner. Caller should retry.
        return 'error';
      }

      // Non-network error (e.g., RLS violation, no rows) — assume onboarding
      setNeedsOnboarding(true);
      return 'onboarding';
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (session?.user?.id) {
      await fetchProfileAndHousehold(session.user.id);
    }
  }, [session?.user?.id, fetchProfileAndHousehold]);

  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let handledInitial = false;

    const retryFetch = (userId: string, attempt: number) => {
      const MAX_RETRIES = 3;
      const delay = 3000 * Math.pow(2, attempt - 1); // 3s, 6s, 12s
      retryTimeoutRef.current = setTimeout(() => {
        fetchProfileAndHousehold(userId).then((r) => {
          if (r === 'error' && attempt < MAX_RETRIES) {
            retryFetch(userId, attempt + 1);
          } else {
            // Either succeeded, got onboarding, or exhausted retries
            setIsLoading(false);
          }
        });
      }, delay);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        setSession(newSession);

        if (event === 'INITIAL_SESSION') {
          if (newSession?.user) {
            handledInitial = true;
            await fetchProfileAndHousehold(newSession.user.id);
          }
          setIsLoading(false);
        } else if (event === 'SIGNED_IN' && newSession?.user) {
          // Skip if INITIAL_SESSION already handled this user (prevents duplicate fetch)
          if (handledInitial) {
            handledInitial = false;
            return;
          }
          setIsLoading(true);
          const result = await fetchProfileAndHousehold(newSession.user.id);
          if (result === 'error') {
            // Network error — keep spinner and retry with backoff (max 3 attempts)
            retryFetch(newSession.user.id, 1);
          } else {
            setIsLoading(false);
          }
        } else if (event === 'SIGNED_OUT') {
          if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
          fetchAbortRef.current?.abort();
          setProfile(null);
          setActiveHousehold(null);
          setMemberships(null);
          setNeedsOnboarding(false);
          queryClient.clear();
          setIsLoading(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      fetchAbortRef.current?.abort();
    };
  }, [fetchProfileAndHousehold]);

  // Navigation guard: route based on auth + onboarding state
  const segments = useSegments();
  useEffect(() => {
    if (isLoading) return;

    // segments[0] is the top-level route group: '(auth)', '(app)', or 'modals'
    const inAuthGroup = segments[0] === '(auth)';
    const inModals = segments[0] === 'modals';
    const inOnboarding = inModals && (segments as string[])[1] === 'onboarding';

    if (!session) {
      if (!inAuthGroup) {
        router.replace('/(auth)/welcome');
      }
    } else if (needsOnboarding) {
      if (!inOnboarding) {
        router.replace('/modals/onboarding');
      }
    } else {
      if (inAuthGroup || inOnboarding) {
        router.replace('/(app)/(home)');
      }
    }
  }, [session, needsOnboarding, isLoading, segments, router]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      addBreadcrumb({ category: 'auth', message: 'Sign out failed', level: 'warning' });
      // Force-clear local state since the listener won't fire
      setSession(null);
      setProfile(null);
      setActiveHousehold(null);
      setMemberships(null);
      setNeedsOnboarding(false);
    }
    queryClient.clear();
  }, []);

  // Memoize context value to prevent unnecessary re-renders
  const value = useMemo<AuthContextType>(() => ({
    session,
    user: session?.user ?? null,
    profile,
    activeHousehold,
    memberships,
    isLoading,
    needsOnboarding,
    signOut,
    refreshProfile,
  }), [session, profile, activeHousehold, memberships, isLoading, needsOnboarding, signOut, refreshProfile]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

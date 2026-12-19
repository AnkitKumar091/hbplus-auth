import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { ALLOWED_DOMAIN, RESTRICTED_MSG, USE_HD_HINT, isAllowedEmail } from '../lib/domain';

WebBrowser.maybeCompleteAuthSession();

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: 'admin' | 'user';
};

type AuthCtx = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signingIn: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSession = useCallback(async (s: Session | null) => {
    // Layer 1: client-side domain check
    if (s && !isAllowedEmail(s.user.email)) {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      setError(RESTRICTED_MSG);
      return;
    }
    if (s) {
      const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).single();
      setProfile((data as Profile) ?? null);
      setError(null);
    } else {
      setProfile(null);
    }
    setSession(s);
  }, []);

  useEffect(() => {
    // Layer 2 (DB trigger) ne reject kiya toh Supabase URL mein error bhejta hai (web)
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search + '&' + window.location.hash.slice(1));
      if (p.get('error')) {
        setError(RESTRICTED_MSG);
        window.history.replaceState({}, '', window.location.pathname);
      }
    }

    supabase.auth
      .getSession()
      .then(({ data }) => handleSession(data.session))
      .finally(() => setLoading(false));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      // callback ke andar seedha supabase call mat karo (deadlock se bachne ke liye)
      setTimeout(() => handleSession(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [handleSession]);

  const signInWithGoogle = async () => {
    setError(null);
    setSigningIn(true);
    try {
      const redirectTo = Linking.createURL('/');
      const queryParams: Record<string, string> = { prompt: 'select_account' };
      if (USE_HD_HINT) queryParams.hd = ALLOWED_DOMAIN;

      if (Platform.OS === 'web') {
        const { error: e } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, queryParams },
        });
        if (e) throw e;
        return; // browser redirect ho jayega
      }

      const { data, error: e } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, queryParams, skipBrowserRedirect: true },
      });
      if (e || !data.url) throw e ?? new Error('Could not start Google sign-in');

      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type === 'success') {
        const raw = res.url.split('#')[1] ?? res.url.split('?')[1] ?? '';
        const params = new URLSearchParams(raw);
        if (params.get('error')) {
          setError(RESTRICTED_MSG);
          return;
        }
        const access_token = params.get('access_token');
        const refresh_token = params.get('refresh_token');
        if (access_token && refresh_token) {
          await supabase.auth.setSession({ access_token, refresh_token });
        }
      }
    } catch (err: any) {
      setError(err?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{ session, profile, loading, signingIn, error, signInWithGoogle, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}
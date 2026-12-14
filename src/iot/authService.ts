import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Profile } from '@/iot/types';

export async function getInitialSessionUser(): Promise<User | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export function subscribeToAuthChanges(
  onUserChange: (user: User | null) => void
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    onUserChange(session?.user ?? null);
  });

  return () => {
    subscription.unsubscribe();
  };
}

export async function signInWithPassword(
  email: string,
  password: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { error: error ? error.message : null };
}

export async function signOutSession(): Promise<void> {
  await supabase.auth.signOut();
}

export async function fetchUserProfileAndMembership(userId: string): Promise<{
  profile: Profile | null;
  isHouseMember: boolean | null;
  profileError: string | null;
}> {
  const [profileRes, memberRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('house_members')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  return {
    profile: profileRes.error
      ? null
      : ((profileRes.data as Profile | null) ?? null),
    isHouseMember: memberRes.error ? null : Boolean(memberRes.data),
    profileError: profileRes.error ? profileRes.error.message : null,
  };
}


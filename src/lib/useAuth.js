// Authentification réelle (Supabase) : e-mail + code attribué par Coach Oswald.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { synchroniser, effacerAppareil, arreterSync } from './store';

const lireCache = (id) => {
  try {
    const c = JSON.parse(localStorage.getItem('oswald_client'));
    return c?.user_id === id ? c : null;
  } catch { return null; }
};

export function useAuth() {
  const [etat, setEtat] = useState({ pret: false, user: null, client: null, isCoach: false });

  const charger = useCallback(async (session) => {
    const user = session?.user ?? null;
    if (!user) {
      arreterSync();
      return setEtat({ pret: true, user: null, client: null, isCoach: false });
    }
    const [admin, fiche] = await Promise.all([
      supabase.from('coach_admins').select('user_id').eq('user_id', user.id).maybeSingle(),
      supabase.from('app_clients').select('*').eq('user_id', user.id).maybeSingle(),
    ]);
    const isCoach = Boolean(admin.data);
    const client = fiche.error ? lireCache(user.id) : fiche.data;
    if (client && !client.blocked) await synchroniser(user.id);
    else arreterSync();
    try { if (client) localStorage.setItem('oswald_client', JSON.stringify(client)); } catch { /* ignore */ }
    setEtat({ pret: true, user, client, isCoach });
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => charger(data.session));
  }, [charger]);

  /* Relit la fiche (blocage, options) sans réécraser les données en cours de saisie. */
  const rafraichir = useCallback(async () => {
    if (!etat.user) return;
    const { data, error } = await supabase.from('app_clients').select('*').eq('user_id', etat.user.id).maybeSingle();
    if (error) return;
    if (data) localStorage.setItem('oswald_client', JSON.stringify(data));
    setEtat((e) => ({ ...e, client: data }));
  }, [etat.user]);

  const login = async (email, code) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: code.trim() });
    if (error) return { ok: false, error: 'E-mail ou code incorrect.' };
    setEtat((e) => ({ ...e, pret: false }));
    await charger(data.session);
    return { ok: true };
  };

  const logout = async () => {
    await supabase.auth.signOut({ scope: 'local' });
    effacerAppareil();
    setEtat({ pret: true, user: null, client: null, isCoach: false });
  };

  return { ...etat, isLoggedIn: Boolean(etat.user), login, logout, rafraichir };
}

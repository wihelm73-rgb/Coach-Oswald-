// Connexion client : e-mail + code attribué par Coach Oswald, vérifiés par Supabase.
// Le client ne peut pas modifier son code ; Coach Oswald peut bloquer l'accès à tout moment.
import { useCallback, useEffect, useState } from 'react';
import { rpc } from './supabaseApi';

const LS_AUTH = 'oswald_auth';
const DELAI_HORS_LIGNE = 24 * 60 * 60 * 1000; // sans réseau, l'accès reste ouvert 24 h au plus

const MESSAGES = {
  identifiants: 'E-mail ou code incorrect.',
  bloque: 'Accès suspendu. Contactez Coach Oswald.',
  verrou: "Trop d'essais. Réessayez dans 15 minutes.",
};

const encoreValable = (s) => Boolean(s?.jeton) && Date.now() - s.verifieLe < DELAI_HORS_LIGNE;

const lire = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_AUTH));
  } catch {
    return null;
  }
};

export function useAuth() {
  const [session, setSession] = useState(() => {
    const s = lire();
    return encoreValable(s) ? s : null;
  });

  useEffect(() => {
    try {
      if (session) localStorage.setItem(LS_AUTH, JSON.stringify(session));
      else localStorage.removeItem(LS_AUTH);
    } catch {
      /* ignore */
    }
  }, [session]);

  // Revérifie au lancement, au retour sur l'application et toutes les 5 minutes.
  const verifier = useCallback(async () => {
    const s = lire();
    if (!s?.jeton) return;
    try {
      const r = await rpc('verifier_session', { p_jeton: s.jeton });
      if (lire()?.jeton !== s.jeton) return;
      setSession(r?.ok ? { ...s, verifieLe: Date.now() } : null);
    } catch {
      if (!encoreValable(s)) setSession(null);
    }
  }, []);

  useEffect(() => {
    verifier();
    const auRetour = () => document.visibilityState === 'visible' && verifier();
    document.addEventListener('visibilitychange', auRetour);
    const minuteur = setInterval(verifier, 5 * 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', auRetour);
      clearInterval(minuteur);
    };
  }, [verifier]);

  const login = async (email, code) => {
    if (!email?.trim() || !code?.trim()) return { ok: false, error: 'E-mail et code requis.' };
    try {
      const r = await rpc('connexion_client', { p_email: email.trim(), p_code: code.trim() });
      if (!r.ok) return { ok: false, error: MESSAGES[r.erreur] || MESSAGES.identifiants };
      setSession({ email: r.email, jeton: r.jeton, verifieLe: Date.now() });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Connexion impossible. Vérifiez votre réseau et réessayez.' };
    }
  };

  const logout = () => {
    if (session?.jeton) rpc('deconnexion_client', { p_jeton: session.jeton }).catch(() => {});
    setSession(null);
  };

  const user = session ? { email: session.email } : null;
  return { user, isLoggedIn: Boolean(user), login, logout };
}

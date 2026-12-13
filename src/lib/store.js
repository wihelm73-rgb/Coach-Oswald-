// Données du client : gardées sur son appareil ET dans l'application (base Supabase).
import { supabase } from './supabase';

const CLES = ['audit', 'tests', 'sessions', 'dashboard', 'profile', 'programs'];
const CACHES = ['oswald_rdv', 'oswald_programmes_coach', 'oswald_client', 'oswald_cgv_signature'];
// Informations de santé : elles ne quittent jamais l'appareil (hébergeur non certifié HDS).
const CHAMPS_SANTE = ['contraintes', 'manifestationsStress'];
let uid = null;

const lire = (k, f = null) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : f; } catch { return f; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const oublier = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

const attente = () => lire('oswald_attente', []);
const marquer = (cle, oui) =>
  ecrire('oswald_attente', oui ? [...new Set([...attente(), cle])] : attente().filter((c) => c !== cle));

const nettoyer = (cle, v) => {
  if (cle === 'audit' && v) return Object.fromEntries(Object.entries(v).filter(([k]) => !CHAMPS_SANTE.includes(k)));
  if (cle === 'sessions') return (v || []).map(({ notes, ...s }) => s);
  return v;
};

async function envoyer(cle) {
  if (!uid) return;
  if (localStorage.getItem(`oswald_${cle}`) === null) return marquer(cle, false);
  const value = lire(`oswald_${cle}`) ?? { vide: true }; // remise à zéro
  const { error } = await supabase.from('app_data')
    .upsert({ user_id: uid, key: cle, value: nettoyer(cle, value), updated_at: new Date().toISOString() });
  // 42501 : écriture refusée (option non débloquée), inutile de réessayer.
  if (!error || error.code === '42501') marquer(cle, false);
}

const minuteries = {};
export function sauver(cle, valeur) {
  ecrire(`oswald_${cle}`, valeur);
  if (!uid) return;
  marquer(cle, true);
  clearTimeout(minuteries[cle]);
  minuteries[cle] = setTimeout(() => envoyer(cle), 800);
}

export function effacerAppareil() {
  uid = null;
  [...CLES.map((c) => `oswald_${c}`), ...CACHES, 'oswald_attente', 'oswald_owner', 'oswald_auth', 'oswald_billing']
    .forEach(oublier);
}

export async function synchroniser(userId) {
  const proprietaire = lire('oswald_owner');
  if (proprietaire && proprietaire !== userId) effacerAppareil();
  ecrire('oswald_owner', userId);
  uid = userId;
  for (const cle of attente()) await envoyer(cle);
  const { data, error } = await supabase.from('app_data').select('key, value').eq('user_id', userId);
  if (error) return;
  const serveur = Object.fromEntries(data.map((l) => [l.key, l.value]));
  for (const cle of CLES) {
    if (attente().includes(cle)) continue;
    if (cle in serveur) {
      const local = lire(`oswald_${cle}`);
      let valeur = serveur[cle];
      if (valeur?.vide) { oublier(`oswald_${cle}`); continue; }
      if (cle === 'audit' && valeur && local) CHAMPS_SANTE.forEach((c) => { valeur = { ...valeur, [c]: local[c] || '' }; });
      if (cle === 'sessions' && Array.isArray(local)) {
        const notes = Object.fromEntries(local.map((s) => [s.id, s.notes]));
        valeur = valeur.map((s) => ({ ...s, notes: notes[s.id] || '' }));
      }
      ecrire(`oswald_${cle}`, valeur);
    } else if (lire(`oswald_${cle}`) !== null) {
      marquer(cle, true);
      await envoyer(cle);
    }
  }
}

export const arreterSync = () => { uid = null; };

if (typeof window !== 'undefined') window.addEventListener('online', () => attente().forEach(envoyer));

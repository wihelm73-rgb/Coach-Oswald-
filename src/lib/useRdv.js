import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

// Rendez-vous du client, avec copie sur l'appareil pour l'affichage hors ligne.
export function useRdv(userId) {
  const [rdvs, setRdvs] = useState(() => {
    try { return JSON.parse(localStorage.getItem('oswald_rdv')) || []; } catch { return []; }
  });
  const recharger = useCallback(async () => {
    const { data, error } = await supabase.from('app_rdv').select('*').eq('user_id', userId).order('start_at');
    if (error) return;
    setRdvs(data);
    try { localStorage.setItem('oswald_rdv', JSON.stringify(data)); } catch { /* ignore */ }
  }, [userId]);
  useEffect(() => { if (userId) recharger(); }, [userId, recharger]);
  return { rdvs, recharger };
}

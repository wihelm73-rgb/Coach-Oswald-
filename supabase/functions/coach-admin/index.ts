// Fonction « coach-admin » : création d'un compte client et attribution de son code.
// Réservée au coach : le jeton de l'appelant est vérifié, puis sa présence dans coach_admins.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reponse = (statut: number, corps: unknown) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Sans caractères ambigus (0/O, 1/I/L).
const creerCode = () => {
  const lettres = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return [...crypto.getRandomValues(new Uint32Array(10))].map((n) => lettres[n % lettres.length]).join('');
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reponse(405, { erreur: 'Méthode refusée' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const jeton = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const { data: auth } = await db.auth.getUser(jeton);
  if (!auth?.user) return reponse(401, { erreur: 'Non connecté' });
  const { data: coach } = await db.from('coach_admins').select('user_id').eq('user_id', auth.user.id).maybeSingle();
  if (!coach) return reponse(403, { erreur: 'Réservé au coach' });

  let d: Record<string, string>;
  try { d = await req.json(); } catch { return reponse(400, { erreur: 'Format' }); }
  const code = creerCode();

  if (d.action === 'nouveau_code') {
    const { data: client } = await db.from('app_clients').select('user_id').eq('user_id', d.user_id).maybeSingle();
    if (!client) return reponse(404, { erreur: 'Client introuvable' });
    const { error } = await db.auth.admin.updateUserById(client.user_id, { password: code });
    return error ? reponse(500, { erreur: error.message }) : reponse(200, { code });
  }

  if (d.action === 'creer') {
    const email = String(d.email ?? '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email) || !['impulsion', 'elite-rituels', 'clarte-endurance'].includes(d.offer)) {
      return reponse(400, { erreur: 'E-mail ou formule invalide' });
    }
    const { data, error } = await db.auth.admin.createUser({ email, password: code, email_confirm: true });
    if (error) return reponse(400, { erreur: error.message });
    const ligne = await db.from('app_clients').insert({
      user_id: data.user.id, email, offer: d.offer,
      first_name: String(d.first_name ?? '').slice(0, 80), last_name: String(d.last_name ?? '').slice(0, 80),
    });
    if (ligne.error) {
      await db.auth.admin.deleteUser(data.user.id);
      return reponse(500, { erreur: ligne.error.message });
    }
    return reponse(200, { code });
  }
  return reponse(400, { erreur: 'Action inconnue' });
});

// Appels aux fonctions Supabase. La clé « publishable » est publique par conception :
// les tables sont protégées par les règles d'accès (RLS).
const URL_PROJET = 'https://jjeflsjvaawvobapxtmk.supabase.co';
const CLE_PUBLIQUE = 'sb_publishable_r3AgcXxK3LHkJDp883vQ2g_owltnYAT';

export async function rpc(fonction, params) {
  const r = await fetch(`${URL_PROJET}/rest/v1/rpc/${fonction}`, {
    method: 'POST',
    headers: { apikey: CLE_PUBLIQUE, 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return r.status === 204 ? null : r.json();
}

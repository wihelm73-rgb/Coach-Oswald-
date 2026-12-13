// Envoi à la fonction Supabase « valider-cgv » (e-mail au client + sauvegarde dans son dossier).
// La clé ci-dessous est la clé publique du projet : elle peut figurer dans l'application.
const URL_FONCTION = 'https://jjeflsjvaawvobapxtmk.supabase.co/functions/v1/valider-cgv';
const CLE_PUBLIQUE = 'sb_publishable_r3AgcXxK3LHkJDp883vQ2g_owltnYAT';

/* Retourne true si le serveur a bien reçu la demande, false sinon (hors ligne, service absent). */
export async function envoyerAuServeur(corps) {
  try {
    const r = await fetch(URL_FONCTION, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CLE_PUBLIQUE },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(20000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/* Référence lisible et horodatée de la validation */
export function creerReference(prefixe) {
  const jour = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const alea = [...crypto.getRandomValues(new Uint8Array(4))].map((n) => n.toString(16).padStart(2, '0')).join('');
  return `${prefixe}-${jour}-${alea.toUpperCase()}`;
}

/* Empreinte SHA-256 des choix validés (intégrité de l'exemplaire) */
export async function empreinte(objet) {
  const octets = new TextEncoder().encode(JSON.stringify(objet));
  const h = await crypto.subtle.digest('SHA-256', octets);
  return [...new Uint8Array(h)].map((n) => n.toString(16).padStart(2, '0')).join('');
}

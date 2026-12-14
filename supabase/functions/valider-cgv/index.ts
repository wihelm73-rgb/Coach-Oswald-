// Agent « valider-cgv » : après validation électronique dans l'application, produit
// l'exemplaire PDF, l'enregistre dans le dossier du client et l'envoie par e-mail
// (copie au coach). Traite aussi la rétractation en ligne et son accusé de réception.
//
// Secrets à définir dans Supabase : BREVO_API_KEY, EMAIL_EXPEDITEUR (adresse vérifiée chez Brevo).
// Déployer avec verify_jwt désactivé : l'application publique n'a pas de compte Supabase.
// Protections : seuls les e-mails déjà présents dans « contacts » déclenchent un envoi,
// 3 demandes au plus par contact et par 24 h, et la réponse ne dit jamais si l'e-mail est connu.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { PDFDocument, StandardFonts, rgb } from 'npm:pdf-lib@1.17.1';
import { CGV } from './cgv.ts';

const COACH = 'coach.oswald@yahoo.com';
const LIMITE_PAR_JOUR = 3;
const OFFRES: Record<string, [string, string]> = {
  impulsion: ['Protocole Impulsion', '10 séances de 15 minutes, au calendrier convenu avec le Coach'],
  'elite-rituels': ['Protocole Élite Rituels', '13 semaines, 5 séances de 15 minutes par semaine'],
  'clarte-endurance': ['Protocole Clarté & Endurance', '26 semaines, 3 séances de 30 minutes par semaine'],
};
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const reponse = (statut: number, corps: unknown) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, 'Content-Type': 'application/json' } });

const texte = (v: unknown, max: number) =>
  typeof v === 'string' && v.trim() && v.length <= max ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim() : null;

const heureParis = (d: Date) =>
  d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'medium' });

const base64 = (o: Uint8Array) => {
  let s = '';
  for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x8000));
  return btoa(s);
};

// Les polices PDF standard ne connaissent que le jeu de caractères occidental.
const imprimable = (t: string) =>
  t.replace(/☐/g, '[ ]').replace(/[  ]/g, ' ').replace(/[^\n\x20-\x7e¡-ÿ–—‘’“”•…Œœ€]/g, '?');

async function exemplairePdf(titre: string, lignes: string[], signature?: Uint8Array) {
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const gras = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]);
  let y = 795;
  const place = (h: number) => {
    if (y - h < 45) { page = pdf.addPage([595, 842]); y = 795; }
  };
  const ecrire = (bloc: string, police = normal, taille = 10) => {
    for (const paragraphe of imprimable(bloc).split('\n')) {
      let ligne = '';
      const poser = () => { place(taille * 1.45); page.drawText(ligne, { x: 45, y, size: taille, font: police }); y -= taille * 1.45; };
      for (const mot of paragraphe.split(' ')) {
        const essai = ligne ? `${ligne} ${mot}` : mot;
        if (ligne && police.widthOfTextAtSize(essai, taille) > 505) { poser(); ligne = mot; } else ligne = essai;
      }
      poser();
    }
  };
  ecrire(titre, gras, 15);
  y -= 8;
  lignes.forEach((l) => ecrire(l));
  if (signature) {
    const img = await pdf.embedPng(signature);
    const e = Math.min(240 / img.width, 90 / img.height);
    place(130);
    y -= 12;
    page.drawRectangle({ x: 45, y: y - 112, width: 260, height: 128, borderWidth: 1, borderColor: rgb(0, 0, 0) });
    ecrire(' Signature personnelle', gras, 11);
    page.drawImage(img, { x: 55, y: y - 92, width: img.width * e, height: img.height * e });
    y -= 115;
  }
  return pdf;
}

async function envoyerEmail(destinataire: string, sujet: string, message: string, nomPdf?: string, octets?: Uint8Array) {
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': Deno.env.get('BREVO_API_KEY')!, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Coach Oswald', email: Deno.env.get('EMAIL_EXPEDITEUR') },
      replyTo: { email: COACH },
      to: [{ email: destinataire }],
      bcc: [{ email: COACH }],
      subject: sujet,
      textContent: message,
      ...(octets ? { attachment: [{ name: nomPdf, content: base64(octets) }] } : {}),
    }),
  });
  if (!r.ok) throw new Error(`Envoi refusé (${r.status})`);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  // Contrôle public : empreinte du texte des CGV embarqué et état de la configuration (aucun secret).
  if (req.method === 'GET') {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(CGV));
    return reponse(200, {
      cgv: [...new Uint8Array(h)].map((n) => n.toString(16).padStart(2, '0')).join(''),
      envoi_configure: Boolean(Deno.env.get('BREVO_API_KEY') && Deno.env.get('EMAIL_EXPEDITEUR')),
    });
  }
  if (req.method !== 'POST') return reponse(405, { erreur: 'methode' });
  if (!Deno.env.get('BREVO_API_KEY') || !Deno.env.get('EMAIL_EXPEDITEUR')) return reponse(503, { erreur: 'envoi_non_configure' });

  const brut = await req.text();
  if (brut.length > 400_000) return reponse(413, { erreur: 'trop_grand' });
  let d: Record<string, unknown>;
  try { d = JSON.parse(brut); } catch { return reponse(400, { erreur: 'format' }); }

  const type = d.type === 'validation' || d.type === 'retractation' ? d.type : null;
  const nom = texte(d.nom, 120);
  const email = texte(d.email, 160)?.toLowerCase();
  const reference = texte(d.reference, 40);
  if (!type || !nom || !email || !/^\S+@\S+\.\S+$/.test(email) || !reference || !/^(CGV|RET)-\d{8}-[0-9A-F]{8}$/.test(reference)) {
    return reponse(400, { erreur: 'champs' });
  }

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const motif = email.replace(/[\\%_]/g, '\\$&');
  const { data: contacts, error } = await db.from('contacts').select('id, owner_id').ilike('email', motif).limit(1);
  if (error) return reponse(500, { erreur: 'base' });
  const contact = contacts?.[0];
  if (!contact) return reponse(200, { recu: true }); // même réponse : ne pas révéler qui est client

  const depuis = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const marque = type === 'validation' ? 'CGV validées%' : 'Rétractation%';
  const { count } = await db.from('interactions').select('id', { count: 'exact', head: true })
    .eq('contact_id', contact.id).like('summary', marque).gte('created_at', depuis);
  if ((count ?? 0) >= LIMITE_PAR_JOUR) return reponse(429, { erreur: 'limite' });

  const maintenant = new Date(); // l'horodatage qui fait foi est celui du serveur
  const commun = { contact_id: contact.id, owner_id: contact.owner_id };

  try {
    if (type === 'retractation') {
      const contrat = texte(d.contrat, 200);
      if (!contrat) return reponse(400, { erreur: 'champs' });
      const message = `Accusé de réception de votre rétractation\n\nNom : ${nom}\nE-mail : ${email}\nContrat concerné : ${contrat}\nReçue le ${heureParis(maintenant)} (heure de Paris)\nRéférence : ${reference}\n\nCoach Oswald`;
      const { error: e } = await db.from('interactions').insert({ ...commun, kind: 'note', direction: 'entrant', summary: `Rétractation ${reference}`, body: message });
      if (e) throw new Error(e.message);
      await envoyerEmail(email, `Accusé de réception de votre rétractation ${reference}`, message);
      return reponse(200, { recu: true });
    }

    const offre = OFFRES[(d.offre as { id?: string })?.id ?? ''];
    const adresse = texte(d.adresse, 240);
    const devis = texte(d.devis, 60);
    const version = texte(d.version, 40);
    const mention = texte(d.mention, 40);
    const image = typeof d.signature === 'string' && d.signature.startsWith('data:image/png;base64,') && d.signature.length < 300_000
      ? d.signature.slice('data:image/png;base64,'.length) : null;
    if (!offre || !adresse || !devis || !version || !mention || !image) return reponse(400, { erreur: 'champs' });

    const lignes = [
      `Référence : ${reference}`,
      `Validée électroniquement le ${heureParis(maintenant)} (heure de Paris)`,
      `Offre choisie : ${offre[0]} : ${offre[1]}`,
      `Client : ${nom} (${d.qualite === 'professionnel' ? 'professionnel' : 'particulier'})`,
      `Adresse : ${adresse}`,
      `E-mail : ${email}`,
      `Proposition de tarifs signée : ${devis} (prix vérifié, déclaré par le client)`,
      `Conditions acceptées : CGV/CGU, version du ${version}`,
      `Début avant la fin du délai de 14 jours : ${d.debutImmediat === true ? 'demandé expressément' : 'non demandé'}`,
      `Informations de santé : ${d.sante === true ? 'traitement accepté' : 'non accepté'}`,
      `Mention du client : ${mention}`,
    ];
    const retractation = `FORMULAIRE DE RÉTRACTATION (à compléter seulement si vous souhaitez vous rétracter)\nÀ Coach Oswald (Oswald Amah, EI), 3 route du Vignolet, 79500 Marcille, ${COACH} :\nJe vous notifie ma rétractation du contrat portant sur la prestation suivante : ……\nCommandée le : ……\nNom : ……\nAdresse : ……\nSignature (si envoi sur papier) : ……\nDate : ……`;

    const octetsSignature = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
    const pdf = await exemplairePdf('Coach Oswald : votre exemplaire du contrat', [...lignes, '', 'CONDITIONS GÉNÉRALES DE VENTE ET D\'UTILISATION', CGV, '', retractation], octetsSignature);
    const octets = await pdf.save();
    const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', octets))].map((n) => n.toString(16).padStart(2, '0')).join('');
    const chemin = `${contact.id}/${reference}.pdf`;

    const depot = await db.storage.from('dossiers-clients').upload(chemin, octets, { contentType: 'application/pdf' });
    if (depot.error) throw new Error(depot.error.message);

    const ecritures = [
      db.from('documents').insert({
        ...commun, doc_type: 'cgvs_signee', title: `CGV validées ${reference}`, storage_path: chemin,
        signed_by: nom, signed_at: maintenant.toISOString(), sha256,
        signature_method: 'validation en ligne + signature tracée (signature électronique simple)',
      }),
      db.from('interactions').insert({ ...commun, kind: 'note', direction: 'entrant', summary: `CGV validées ${reference}`, body: lignes.join('\n') }),
    ];
    if (d.sante === true) {
      ecritures.push(db.from('consents').insert({ ...commun, purpose: 'donnees_sante', granted: true, proof: `Case facultative cochée, ${reference}` }));
    }
    for (const r of await Promise.all(ecritures)) if (r.error) throw new Error(r.error.message);

    await envoyerEmail(
      email,
      `Votre exemplaire Coach Oswald ${reference}`,
      `Bonjour ${nom},\n\nVous trouverez ci-joint votre exemplaire : choix de l'offre, conditions acceptées et formulaire de rétractation. Conservez-le.\n\nPour vous rétracter en ligne : bouton « Renoncer au contrat ici » dans la rubrique CGV de l'application.\n\nCoach Oswald`,
      `${reference}.pdf`,
      octets,
    );
    return reponse(200, { recu: true });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return reponse(500, { erreur: 'traitement' });
  }
});

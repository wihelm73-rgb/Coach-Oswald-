import { useEffect, useRef, useState } from 'react';
import { envoyerAuServeur, creerReference, empreinte } from '../lib/envoiCgv';

// Choix de l'offre, validation électronique et signature personnelle des CGV.
// Étapes : choix → récapitulatif (correction possible) → validation → accusé de réception.
const OFFRES = [
  { id: 'impulsion', nom: 'Protocole Impulsion', detail: '10 séances de 15 minutes en groupe, de 12h00 à 12h30, connexion 5 minutes avant chaque séance' },
  { id: 'elite-rituels', nom: 'Protocole Élite Rituels', detail: '13 semaines · 5 séances de 15 minutes par semaine, connexion 5 minutes avant chaque séance' },
  { id: 'clarte-endurance', nom: 'Protocole Clarté & Endurance', detail: '26 semaines · 3 séances de 30 minutes par semaine, connexion 5 minutes avant chaque séance' },
];

const LS_SIGNATURE = 'oswald_cgv_signature';
const loadLS = (k, f) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : f; } catch { return f; } };
const saveLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

const fmtDate = (iso) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

const lignesRecap = (s) => [
  ['Offre choisie', s.offre.nom],
  ['Contenu', s.offre.detail],
  ['Client', s.nom],
  ['Qualité', s.qualite === 'professionnel' ? 'Professionnel' : 'Particulier'],
  ['Adresse', s.adresse],
  ['E-mail', s.email],
  ['Proposition de tarifs signée', s.devis],
  ['Version des CGV/CGU', s.version],
  ['CGV/CGU acceptées', 'Oui'],
  ['Début avant la fin des 14 jours', s.debutImmediat ? 'Oui, demandé expressément' : 'Non'],
  ['Informations de santé', s.sante ? 'Traitement accepté' : 'Non accepté'],
];

/* Exemplaire signé sous forme d'image, conservé par le client */
async function creerExemplaire(s) {
  const img = new Image();
  img.src = s.signature;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1300;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000';
  g.font = 'bold 36px sans-serif';
  g.fillText('Coach Oswald : validation des CGV/CGU', 60, 90);
  g.font = '24px sans-serif';
  lignesRecap(s).forEach(([cle, valeur], i) => g.fillText(`${cle} : ${valeur}`, 60, 160 + i * 44, 1080));
  const y = 160 + lignesRecap(s).length * 44 + 30;
  g.fillText(`Référence : ${s.reference}`, 60, y);
  g.fillText(`Validé électroniquement le ${fmtDate(s.date)}`, 60, y + 44);
  g.font = '18px monospace';
  g.fillText(`SHA-256 ${s.sha256}`, 60, y + 80, 1080);
  g.strokeRect(60, y + 110, 1080, 340);
  g.font = 'bold 26px sans-serif';
  g.fillText('Signature personnelle', 90, y + 155);
  g.font = 'italic 24px sans-serif';
  g.fillText(s.mention, 90, y + 195);
  const echelle = Math.min(900 / img.width, 220 / img.height);
  g.drawImage(img, 90, y + 215, img.width * echelle, img.height * echelle);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

const VIDE = {
  offreId: '', qualite: '', nom: '', email: '', adresse: '', devis: '',
  prixVerifie: false, accepte: false, debutImmediat: false, sante: false, mention: '',
};
const normaliser = (t) => t.trim().toLowerCase().replace(/\s+/g, ' ');

export default function SignatureCgv({ version }) {
  const [signe, setSigne] = useState(() => {
    const s = loadLS(LS_SIGNATURE, null);
    return s?.reference ? s : null;
  });
  const [f, setF] = useState(VIDE);
  const [etape, setEtape] = useState('choix');
  const [trace, setTrace] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const canvasRef = useRef(null);
  const dessin = useRef(false);
  const hautRef = useRef(null);
  const set = (cle) => (e) =>
    setF((v) => ({ ...v, [cle]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const premierAffichage = useRef(true);
  useEffect(() => {
    if (premierAffichage.current) { premierAffichage.current = false; return; }
    hautRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [etape]);

  const point = (e) => {
    const c = canvasRef.current;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height];
  };
  const debut = (e) => {
    e.target.setPointerCapture(e.pointerId);
    dessin.current = true;
    const g = canvasRef.current.getContext('2d');
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.strokeStyle = '#000';
    g.beginPath();
    g.moveTo(...point(e));
  };
  const bouge = (e) => {
    if (!dessin.current) return;
    const g = canvasRef.current.getContext('2d');
    g.lineTo(...point(e));
    g.stroke();
    setTrace(true);
  };
  const fin = () => { dessin.current = false; };
  const effacer = () => {
    const c = canvasRef.current;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    setTrace(false);
  };

  const complet =
    f.offreId && f.qualite && f.nom.trim() && f.adresse.trim() && f.devis.trim() &&
    /^\S+@\S+\.\S+$/.test(f.email) && f.prixVerifie && f.accepte &&
    normaliser(f.mention) === 'lu et approuvé' && trace;

  const brouillon = () => ({
    version,
    offre: OFFRES.find((o) => o.id === f.offreId),
    qualite: f.qualite,
    nom: f.nom.trim(),
    email: f.email.trim().toLowerCase(),
    adresse: f.adresse.trim(),
    devis: f.devis.trim(),
    debutImmediat: f.debutImmediat,
    sante: f.sante,
    mention: f.mention.trim(),
  });

  const verifier = (e) => {
    e.preventDefault();
    if (complet) setEtape('recap');
  };

  const valider = async () => {
    setEnvoi(true);
    const s = { ...brouillon(), date: new Date().toISOString(), reference: creerReference('CGV') };
    s.signature = canvasRef.current.toDataURL('image/png');
    s.sha256 = await empreinte(s);
    s.transmis = await envoyerAuServeur({ type: 'validation', ...s });
    saveLS(LS_SIGNATURE, s);
    setSigne(s);
    setEnvoi(false);
  };

  const transmettre = async () => {
    const blob = await creerExemplaire(signe);
    const fichier = new File([blob], 'CGV signees Coach Oswald.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: 'CGV signées' });
      } catch {
        /* partage annulé */
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fichier.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const recommencer = () => {
    saveLS(LS_SIGNATURE, null);
    setSigne(null);
    setF(VIDE);
    setEtape('choix');
    setTrace(false);
  };

  const recap = signe || (etape === 'recap' ? brouillon() : null);

  return (
    <section id="cgv-signature" ref={hautRef} className="cgv-article cgv-signature">
      <h3>Choix de l'offre, validation et signature électronique</h3>

      {recap && (
        <dl className="recap">
          {lignesRecap(recap).map(([cle, valeur]) => (
            <div key={cle}><dt>{cle}</dt><dd>{valeur}</dd></div>
          ))}
        </dl>
      )}

      {signe && (
        <>
          <p className="accuse" role="status">
            <strong>Validation enregistrée.</strong> Référence {signe.reference}, le {fmtDate(signe.date)}.
            <br />
            {signe.transmis
              ? `Demande transmise au serveur. Si ${signe.email} est l'adresse enregistrée chez Coach Oswald, votre exemplaire vous est envoyé par e-mail. Sinon, contactez-le.`
              : "L'envoi automatique n'a pas abouti : conservez votre exemplaire et transmettez-le à Coach Oswald."}
          </p>
          <div className="signature-perso">
            <h4>Signature personnelle</h4>
            <p>{signe.mention}</p>
            <img className="signature-image" src={signe.signature} alt={`Signature de ${signe.nom}`} />
          </div>
          <div className="signature-actions">
            <button type="button" className="btn-signer" onClick={transmettre}>Enregistrer mon exemplaire</button>
            <button type="button" className="btn-effacer" onClick={recommencer}>Nouvelle validation</button>
          </div>
        </>
      )}

      {/* Le formulaire reste monté pendant le récapitulatif pour conserver la signature tracée */}
      {!signe && (
        <form onSubmit={verifier}>
          <div className="etape-choix" hidden={etape !== 'choix'}>
            <fieldset className="offres-choix">
              <legend>Je choisis mon offre (une seule)</legend>
              {OFFRES.map((o) => (
                <label key={o.id} className={f.offreId === o.id ? 'coche' : ''}>
                  <input type="radio" name="offre" checked={f.offreId === o.id} onChange={() => setF((v) => ({ ...v, offreId: o.id }))} />
                  <span><strong>{o.nom}</strong><br />{o.detail}</span>
                </label>
              ))}
            </fieldset>

            <fieldset className="offres-choix">
              <legend>Je contracte en tant que</legend>
              {[['particulier', 'Particulier'], ['professionnel', 'Professionnel (pour mon activité)']].map(([v, l]) => (
                <label key={v} className={f.qualite === v ? 'coche' : ''}>
                  <input type="radio" name="qualite" checked={f.qualite === v} onChange={() => setF((x) => ({ ...x, qualite: v }))} />
                  <span>{l}</span>
                </label>
              ))}
            </fieldset>

            <div className="signature-champs">
              <label>Nom et prénom<input value={f.nom} onChange={set('nom')} autoComplete="name" maxLength={120} /></label>
              <label>E-mail<input type="email" value={f.email} onChange={set('email')} autoComplete="email" maxLength={160} /></label>
              <label>Adresse postale<input value={f.adresse} onChange={set('adresse')} autoComplete="street-address" maxLength={240} /></label>
              <label>Référence de la proposition de tarifs signée<input value={f.devis} onChange={set('devis')} maxLength={60} /></label>
            </div>

            <label className="signature-accord">
              <input type="checkbox" checked={f.prixVerifie} onChange={set('prixVerifie')} />
              <span>J'ai reçu par e-mail la proposition de tarifs, je l'ai datée et signée, et j'en ai vérifié le prix total et l'échéancier. (obligatoire)</span>
            </label>
            <label className="signature-accord">
              <input type="checkbox" checked={f.accepte} onChange={set('accepte')} />
              <span>J'ai lu et j'accepte les conditions générales de vente et d'utilisation, dont le droit de rétractation (article 6) et le traitement de mes données (article 13). (obligatoire)</span>
            </label>
            <label className="signature-accord">
              <input type="checkbox" checked={f.debutImmediat} onChange={set('debutImmediat')} />
              <span>Je demande expressément que les séances commencent avant la fin du délai de rétractation de 14 jours. Si je me rétracte, je paierai les séances déjà réalisées ; je perdrai ce droit une fois la prestation entièrement exécutée. (facultatif)</span>
            </label>
            <label className="signature-accord">
              <input type="checkbox" checked={f.sante} onChange={set('sante')} />
              <span>J'accepte que Coach Oswald utilise les informations de santé que je lui signale (blessures, limitations) pour adapter les séances. Je peux retirer cet accord à tout moment. (facultatif)</span>
            </label>

            <div className="signature-perso">
              <h4>Signature personnelle</h4>
              <label className="mention">
                Recopiez « Lu et approuvé »
                <input value={f.mention} onChange={set('mention')} autoComplete="off" maxLength={40} />
              </label>
              <p className="signature-aide">Signez avec le doigt ou le stylet dans le cadre :</p>
              <canvas
                ref={canvasRef}
                className="signature-pad"
                width={600}
                height={180}
                onPointerDown={debut}
                onPointerMove={bouge}
                onPointerUp={fin}
                onPointerCancel={fin}
              />
              <div className="signature-actions">
                <button type="button" className="btn-effacer" onClick={effacer}>Effacer la signature</button>
              </div>
            </div>

            <div className="signature-actions">
              <button type="submit" className="btn-signer" disabled={!complet}>Vérifier avant de valider</button>
            </div>
          </div>

          {etape === 'recap' && (
            <>
              <p className="signature-aide">
                Vérifiez le récapitulatif ci-dessus. Le bouton de validation vaut validation électronique de
                votre commande ; le prix est celui de la proposition de tarifs que vous avez signée.
              </p>
              <div className="signature-actions">
                <button type="button" className="btn-signer" onClick={valider} disabled={envoi}>
                  {envoi ? 'Envoi en cours…' : 'Valider ma commande avec obligation de paiement'}
                </button>
                <button type="button" className="btn-effacer" onClick={() => setEtape('choix')} disabled={envoi}>
                  Corriger mes choix
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </section>
  );
}

import { useRef, useState } from 'react';

// Choix de l'offre et signature des CGV. Tout reste sur l'appareil : le client transmet
// lui-même l'exemplaire signé au coach (partage ou téléchargement).
const OFFRES = [
  { id: 'impulsion', nom: 'Protocole Impulsion', detail: '10 séances de 15 minutes, au calendrier convenu avec le Coach' },
  { id: 'elite-rituels', nom: 'Protocole Élite Rituels', detail: '13 semaines · 5 séances de 15 minutes par semaine' },
  { id: 'clarte-endurance', nom: 'Protocole Clarté & Endurance', detail: '26 semaines · 3 séances de 30 minutes par semaine' },
];

const LS_SIGNATURE = 'oswald_cgv_signature';
const loadLS = (k, f) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : f; } catch { return f; } };
const saveLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

const fmtDate = (iso) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

/* Exemplaire signé sous forme d'image, à envoyer au coach */
async function creerExemplaire(s) {
  const img = new Image();
  img.src = s.signature;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 900;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000';
  g.font = 'bold 36px sans-serif';
  g.fillText('Coach Oswald : acceptation des CGV/CGU', 60, 90);
  g.font = '26px sans-serif';
  [
    `Version des conditions : ${s.version}`,
    `Offre choisie : ${s.offre.nom}`,
    s.offre.detail,
    `Client : ${s.nom}`,
    `E-mail : ${s.email}`,
    `Signé le : ${fmtDate(s.date)}`,
    "J'ai lu et j'accepte les conditions générales de vente et d'utilisation.",
    'Signature :',
  ].forEach((ligne, i) => g.fillText(ligne, 60, 170 + i * 52));
  const echelle = Math.min(1000 / img.width, 260 / img.height);
  g.drawImage(img, 60, 590, img.width * echelle, img.height * echelle);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

export default function SignatureCgv({ version, coachEmail }) {
  const [signe, setSigne] = useState(() => loadLS(LS_SIGNATURE, null));
  const [offreId, setOffreId] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [accepte, setAccepte] = useState(false);
  const [trace, setTrace] = useState(false);
  const canvasRef = useRef(null);
  const dessin = useRef(false);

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

  const complet = offreId && nom.trim() && /^\S+@\S+\.\S+$/.test(email) && accepte && trace;

  const signer = (e) => {
    e.preventDefault();
    if (!complet) return;
    const s = {
      version,
      offre: OFFRES.find((o) => o.id === offreId),
      nom: nom.trim(),
      email: email.trim(),
      date: new Date().toISOString(),
      signature: canvasRef.current.toDataURL('image/png'),
    };
    saveLS(LS_SIGNATURE, s);
    setSigne(s);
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
    setOffreId('');
    setAccepte(false);
    setTrace(false);
  };

  return (
    <section id="cgv-signature" className="cgv-article cgv-signature">
      <h3>Choix de l'offre et signature électronique</h3>

      {signe ? (
        <>
          <p>
            <strong>{signe.offre.nom}</strong> : {signe.offre.detail}
            <br />
            Signé par <strong>{signe.nom}</strong> ({signe.email}) le {fmtDate(signe.date)}, version du{' '}
            {signe.version}.
          </p>
          <img className="signature-image" src={signe.signature} alt={`Signature de ${signe.nom}`} />
          <p className="signature-aide">
            Transmettez votre exemplaire signé à Coach Oswald ({coachEmail}) : il n'est pas envoyé
            automatiquement.
          </p>
          <div className="signature-actions">
            <button type="button" className="btn-signer" onClick={transmettre}>Transmettre mon exemplaire</button>
            <button type="button" className="btn-effacer" onClick={recommencer}>Refaire la signature</button>
          </div>
        </>
      ) : (
        <form onSubmit={signer}>
          <fieldset className="offres-choix">
            <legend>Je choisis mon offre (une seule)</legend>
            {OFFRES.map((o) => (
              <label key={o.id} className={offreId === o.id ? 'coche' : ''}>
                <input type="checkbox" checked={offreId === o.id} onChange={() => setOffreId(offreId === o.id ? '' : o.id)} />
                <span><strong>{o.nom}</strong><br />{o.detail}</span>
              </label>
            ))}
          </fieldset>

          <div className="signature-champs">
            <label>Nom et prénom<input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" /></label>
            <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          </div>

          <label className="signature-accord">
            <input type="checkbox" checked={accepte} onChange={(e) => setAccepte(e.target.checked)} />
            <span>J'ai lu et j'accepte les conditions générales de vente et d'utilisation.</span>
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
            <button type="submit" className="btn-signer" disabled={!complet}>Valider et signer</button>
            <button type="button" className="btn-effacer" onClick={effacer}>Effacer</button>
          </div>
        </form>
      )}
    </section>
  );
}

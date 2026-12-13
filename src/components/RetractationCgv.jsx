import { useState } from 'react';
import { envoyerAuServeur, creerReference } from '../lib/envoiCgv';

// Fonction de rétractation en ligne (Code de la consommation, L.221-21 et D.221-5) :
// « Renoncer au contrat ici » → saisie → « Confirmer la rétractation » → accusé daté.
const VIDE = { nom: '', email: '', contrat: '' };

export default function RetractationCgv({ coachEmail }) {
  const [ouvert, setOuvert] = useState(false);
  const [f, setF] = useState(VIDE);
  const [accuse, setAccuse] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const set = (cle) => (e) => setF((v) => ({ ...v, [cle]: e.target.value }));
  const complet = f.nom.trim() && /^\S+@\S+\.\S+$/.test(f.email) && f.contrat.trim();

  const confirmer = async (e) => {
    e.preventDefault();
    if (!complet) return;
    setEnvoi(true);
    const d = {
      nom: f.nom.trim(),
      email: f.email.trim().toLowerCase(),
      contrat: f.contrat.trim(),
      date: new Date().toISOString(),
      reference: creerReference('RET'),
    };
    d.transmis = await envoyerAuServeur({ type: 'retractation', ...d });
    setAccuse(d);
    setEnvoi(false);
  };

  const quand = accuse && new Date(accuse.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'medium' });
  const courriel = accuse && `mailto:${coachEmail}?subject=${encodeURIComponent(`Rétractation ${accuse.reference}`)}&body=${encodeURIComponent(
    `Je vous notifie ma rétractation du contrat : ${accuse.contrat}\nNom : ${accuse.nom}\nE-mail : ${accuse.email}\nDate et heure : ${quand}\nRéférence : ${accuse.reference}`,
  )}`;

  return (
    <section id="cgv-renonciation" className="cgv-article cgv-signature">
      <h3>Droit de rétractation en ligne</h3>

      {!ouvert && (
        <button type="button" className="btn-effacer" onClick={() => setOuvert(true)}>
          Renoncer au contrat ici
        </button>
      )}

      {ouvert && !accuse && (
        <form onSubmit={confirmer}>
          <div className="signature-champs">
            <label>Nom et prénom<input value={f.nom} onChange={set('nom')} autoComplete="name" maxLength={120} /></label>
            <label>E-mail pour l'accusé de réception<input type="email" value={f.email} onChange={set('email')} autoComplete="email" maxLength={160} /></label>
            <label>Contrat concerné (référence, offre ou proposition de tarifs)<input value={f.contrat} onChange={set('contrat')} maxLength={200} /></label>
          </div>
          <div className="signature-actions">
            <button type="submit" className="btn-signer" disabled={!complet || envoi}>
              {envoi ? 'Envoi en cours…' : 'Confirmer la rétractation'}
            </button>
            <button type="button" className="btn-effacer" onClick={() => setOuvert(false)}>Annuler</button>
          </div>
        </form>
      )}

      {accuse && (
        <div role="status">
          <p>
            <strong>Rétractation de {accuse.nom}</strong> pour « {accuse.contrat} », le {quand}.
            Référence {accuse.reference}.
          </p>
          <p>
            {accuse.transmis
              ? "Demande transmise au serveur. Envoyez aussi l'e-mail ci-dessous pour en garder une preuve."
              : "L'envoi automatique n'a pas abouti : envoyez l'e-mail ci-dessous pour notifier votre rétractation."}
          </p>
          <div className="signature-actions">
            <a className="btn-signer" href={courriel}>Envoyer par e-mail</a>
          </div>
        </div>
      )}
    </section>
  );
}

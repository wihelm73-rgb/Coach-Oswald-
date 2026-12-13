import { FaReceipt, FaLock, FaCheckCircle, FaWallet, FaCalendarCheck } from 'react-icons/fa';
import { OFFRES, decompte } from '../lib/offres';
import { useRdv } from '../lib/useRdv';
import './BillingPage.css';

// Aucun montant n'est affiché dans l'application : le tarif figure sur la facture
// transmise au client, réglée par lien sécurisé Crédit Agricole.
export default function BillingPage({ client }) {
  const { rdvs } = useRdv(client?.user_id);
  const { total, faites, restantes } = decompte(client?.offer, rdvs);

  return (
    <div className="billing-page">
      <div className="billing-intro">
        <h2>Facturation & paiement</h2>
        <p className="muted">Décompte des séances et règlement.</p>
      </div>

      <div className="mock-banner">
        <FaLock />
        <span>
          <strong>Les paiements s'effectuent par un lien sécurisé du Crédit Agricole.</strong>{' '}
          La tarification apparaît sur la facture émise, transmise directement au client par voie
          sécurisée et réglée dans l'application de la banque Crédit Agricole. Les paiements restent
          confidentiels et ne figurent pas sur l'application de suivi.
        </span>
      </div>

      {client && (
        <>
          <div className="kpi-row">
            <div className="kpi">
              <FaWallet className="kpi-ic" />
              <span className="kpi-num">{restantes}</span>
              <span className="kpi-lbl">Séances restantes</span>
            </div>
            <div className="kpi">
              <FaCheckCircle className="kpi-ic green" />
              <span className="kpi-num">{faites}</span>
              <span className="kpi-lbl">Séances pointées</span>
            </div>
            <div className="kpi">
              <FaCalendarCheck className="kpi-ic orange" />
              <span className="kpi-num">{total}</span>
              <span className="kpi-lbl">Séances de la formule</span>
            </div>
          </div>
          <p className="muted">Une séance non annulée est pointée automatiquement 24 h après son horaire.</p>
        </>
      )}

      <div className="billing-grid">
        <section className="panel">
          <h3><FaReceipt /> Les formules</h3>
          <ul className="pack-list">
            {Object.entries(OFFRES).map(([id, o]) => (
              <li key={id} className="pack-item">{o.label}{client?.offer === id ? ' (la vôtre)' : ''}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

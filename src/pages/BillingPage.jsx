import { useState, useEffect } from 'react';
import {
  FaFileInvoiceDollar, FaPlus, FaMinus, FaWallet, FaLock, FaReceipt,
  FaCheckCircle, FaHourglassHalf, FaCreditCard,
} from 'react-icons/fa';
import './BillingPage.css';

/* =====================================================================
 * CONFIGURATION FACTURATION
 * Aucun montant n'est affiché dans l'application : le tarif figure sur la
 * facture transmise au client, réglée par lien sécurisé Crédit Agricole.
 * ===================================================================== */
const FORMULES = [
  '10 séances',
  '5 séances de 15 minutes / semaine · 13 semaines',
  '3 séances de 30 minutes / semaine · 26 semaines',
];

const FACTURES = [
  { libelle: '10 séances', lignes: [{ nom: '10 séances', payee: true }] },
  {
    libelle: '13 semaines',
    lignes: [
      { nom: '1er mois', payee: true },
      { nom: '2e mois', payee: false },
      { nom: '3e mois', payee: false },
    ],
  },
];

const LS_BILLING = 'oswald_billing';
const loadLS = (k, f) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : f; } catch { return f; } };
const saveLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

export default function BillingPage() {
  // Version du forfait : une ancienne valeur enregistrée sur l'appareil est remplacée.
  const [forfait, setForfait] = useState(() => {
    const saved = loadLS(LS_BILLING, {});
    return (saved.version === 2 && saved.forfait) || { achetees: 46, consommees: 3 };
  });

  // Réécrit la clé sans les anciennes factures chiffrées de démonstration.
  useEffect(() => { saveLS(LS_BILLING, { version: 2, forfait }); }, [forfait]);

  const restantes = Math.max(0, forfait.achetees - forfait.consommees);

  const [lienInfo, setLienInfo] = useState(false);


  const decompter = (delta) =>
    setForfait((f) => ({ ...f, consommees: Math.min(f.achetees, Math.max(0, f.consommees + delta)) }));

  return (
    <div className="billing-page">
      <div className="billing-intro">
        <h2>Facturation & paiement</h2>
        <p className="muted">Décompte des séances et factures.</p>
      </div>

      <p className="demo-note"><strong>Démonstration :</strong> les statuts affichés sur cette page sont des exemples.</p>

      <div className="mock-banner">
        <FaLock />
        <span>
          <strong>Les paiements seront à effectuer par un lien sécurisé du Crédit Agricole.</strong>{' '}
          La tarification apparaît sur la facture émise, transmise directement au client par voie
          sécurisée et réglée dans l'application de la banque Crédit Agricole. Pour des raisons de sécurité
          et de protection des données (RGPD), les paiements restent confidentiels dans l'application du
          Crédit Agricole et ne figurent pas sur l'application de suivi.
        </span>
      </div>

      <div className="kpi-row">
        <div className="kpi">
          <FaWallet className="kpi-ic" />
          <span className="kpi-num">{restantes}</span>
          <span className="kpi-lbl">Séances restantes</span>
        </div>
        <div className="kpi">
          <FaCheckCircle className="kpi-ic green" />
          <span className="kpi-num">1er mois</span>
          <span className="kpi-lbl">Total réglé</span>
        </div>
        <div className="kpi">
          <FaHourglassHalf className="kpi-ic orange" />
          <span className="kpi-num">2e et 3e mois</span>
          <span className="kpi-lbl">En attente</span>
        </div>
      </div>

      <div className="billing-grid">
        <section className="panel">
          <h3><FaReceipt /> Décompte des séances</h3>
          <div className="forfait-bar">
            <div className="forfait-fill" style={{ width: `${forfait.achetees ? (forfait.consommees / forfait.achetees) * 100 : 0}%` }} />
          </div>
          <p className="forfait-txt">
            <strong>{forfait.consommees}</strong> consommées sur <strong>{forfait.achetees}</strong> ·
            <strong className="hl"> {restantes} restantes</strong>
          </p>
          <div className="counter">
            <button className="counter-btn" aria-label="Retirer une séance" onClick={() => decompter(-1)} disabled={forfait.consommees <= 0}><FaMinus /></button>
            <span>Pointer une séance</span>
            <button className="counter-btn" aria-label="Pointer une séance" onClick={() => decompter(1)} disabled={restantes <= 0}><FaPlus /></button>
          </div>

          <h4 className="recharge-title">Les formules</h4>
          <ul className="pack-list">
            {FORMULES.map((f) => (
              <li key={f} className="pack-item">{f}</li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h3><FaFileInvoiceDollar /> Mes factures</h3>
          <div className="invoice-list">
            {FACTURES.map((f) => (
              <div key={f.libelle} className="invoice-item">
                {f.lignes.length > 1 && <span className="invoice-lbl">{f.libelle}</span>}
                {f.lignes.map((l) => (
                  <div key={l.nom} className="echeance">
                    <span>{l.nom}</span>
                    {l.payee ? (
                      <span className="invoice-status pay"><FaCheckCircle /> Payée</span>
                    ) : (
                      <>
                        <span className="invoice-status wait"><FaHourglassHalf /> En attente</span>
                        <button className="pay-btn" onClick={() => setLienInfo(true)}>
                          <FaCreditCard /> Payer
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
          {lienInfo && (
            <p className="lien-info" role="status">
              <FaLock /> Le lien sécurisé du Crédit Agricole vous est transmis avec la facture. Réglez
              depuis l'application de la banque.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
